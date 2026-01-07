import React, { useMemo } from "react";
import { View, StyleSheet, Dimensions } from "react-native";
import Svg, { Path, Circle, Defs, LinearGradient, Stop, G, Line, Text as SvgText } from "react-native-svg";
import Animated, { useAnimatedProps, useSharedValue, withTiming, withDelay } from "react-native-reanimated";
import { useTheme } from "@/hooks/useTheme";
import { Spacing } from "@/constants/theme";
import { ThemedText } from "@/components/ThemedText";

interface DataPoint {
  label: string;
  value: number;
}

interface SpendingChartProps {
  data: DataPoint[];
  height?: number;
}

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export function SpendingChart({ data, height = 180 }: SpendingChartProps) {
  const { theme, isDark } = useTheme();
  const width = Dimensions.get("window").width - Spacing.xl * 2 - Spacing.lg * 2;
  
  const progress = useSharedValue(0);

  React.useEffect(() => {
    progress.value = 0;
    progress.value = withDelay(100, withTiming(1, { duration: 800 }));
  }, [data]);

  const chartData = useMemo(() => {
    if (data.length === 0) return null;

    const maxValue = Math.max(...data.map((d) => d.value), 1);
    const minValue = 0;
    const padding = { top: 20, right: 10, bottom: 30, left: 10 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;
    
    const points = data.map((d, i) => ({
      x: padding.left + (i / Math.max(data.length - 1, 1)) * chartWidth,
      y: padding.top + chartHeight - ((d.value - minValue) / (maxValue - minValue)) * chartHeight,
      value: d.value,
      label: d.label,
    }));

    let pathD = "";
    let areaD = "";

    if (points.length > 1) {
      pathD = points.reduce((acc, point, i) => {
        if (i === 0) return `M ${point.x} ${point.y}`;
        const prev = points[i - 1];
        const cp1x = prev.x + (point.x - prev.x) / 3;
        const cp2x = prev.x + (point.x - prev.x) * 2 / 3;
        return `${acc} C ${cp1x} ${prev.y} ${cp2x} ${point.y} ${point.x} ${point.y}`;
      }, "");

      areaD = `${pathD} L ${points[points.length - 1].x} ${height - padding.bottom} L ${points[0].x} ${height - padding.bottom} Z`;
    }

    return { points, pathD, areaD, maxValue, padding, chartWidth, chartHeight };
  }, [data, width, height]);

  if (!chartData || data.length === 0) {
    return (
      <View style={[styles.container, { height }]}>
        <ThemedText type="small" style={{ color: theme.textSecondary, textAlign: "center" }}>
          No spending data for this period
        </ThemedText>
      </View>
    );
  }

  const { points, pathD, areaD, padding } = chartData;

  const gridLines = [0, 0.25, 0.5, 0.75, 1];

  return (
    <View style={[styles.container, { height }]}>
      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id="lineGradient" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0%" stopColor={theme.primary} stopOpacity="1" />
            <Stop offset="100%" stopColor={isDark ? "#34D399" : "#059669"} stopOpacity="1" />
          </LinearGradient>
          <LinearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={theme.primary} stopOpacity="0.3" />
            <Stop offset="100%" stopColor={theme.primary} stopOpacity="0" />
          </LinearGradient>
        </Defs>

        {gridLines.map((ratio, i) => {
          const y = padding.top + (1 - ratio) * chartData.chartHeight;
          return (
            <Line
              key={i}
              x1={padding.left}
              y1={y}
              x2={width - padding.right}
              y2={y}
              stroke={theme.border}
              strokeWidth={1}
              strokeDasharray="4 4"
              opacity={0.5}
            />
          );
        })}

        <Path d={areaD} fill="url(#areaGradient)" />

        <Path
          d={pathD}
          stroke="url(#lineGradient)"
          strokeWidth={3}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {points.map((point, i) => (
          <G key={i}>
            <Circle
              cx={point.x}
              cy={point.y}
              r={6}
              fill={theme.backgroundRoot}
              stroke={theme.primary}
              strokeWidth={3}
            />
            <SvgText
              x={point.x}
              y={height - 8}
              fontSize={10}
              fill={theme.textSecondary}
              textAnchor="middle"
            >
              {point.label}
            </SvgText>
          </G>
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: "center",
    alignItems: "center",
  },
});
