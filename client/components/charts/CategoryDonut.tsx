import React, { useMemo } from "react";
import { View, StyleSheet } from "react-native";
import Svg, { G, Path, Circle } from "react-native-svg";
import Animated, { useSharedValue, withTiming, withDelay, useAnimatedProps } from "react-native-reanimated";
import { useTheme } from "@/hooks/useTheme";
import { ThemedText } from "@/components/ThemedText";
import { CategoryColors } from "@/constants/theme";
import { Spacing } from "@/constants/theme";

interface CategoryData {
  name: string;
  amount: number;
  color: string;
}

interface CategoryDonutProps {
  data: CategoryData[];
  size?: number;
  strokeWidth?: number;
  centerLabel?: string;
  centerValue?: string;
}

const AnimatedPath = Animated.createAnimatedComponent(Path);

function polarToCartesian(centerX: number, centerY: number, radius: number, angleInDegrees: number) {
  const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0;
  return {
    x: centerX + radius * Math.cos(angleInRadians),
    y: centerY + radius * Math.sin(angleInRadians),
  };
}

function describeArc(x: number, y: number, radius: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(x, y, radius, endAngle);
  const end = polarToCartesian(x, y, radius, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";
  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArcFlag} 0 ${end.x} ${end.y}`;
}

export function CategoryDonut({
  data,
  size = 160,
  strokeWidth = 24,
  centerLabel,
  centerValue,
}: CategoryDonutProps) {
  const { theme } = useTheme();
  
  const progress = useSharedValue(0);

  React.useEffect(() => {
    progress.value = 0;
    progress.value = withDelay(200, withTiming(1, { duration: 1000 }));
  }, [data]);

  const chartData = useMemo(() => {
    const total = data.reduce((sum, d) => sum + d.amount, 0);
    if (total === 0) return [];

    let currentAngle = 0;
    return data.map((d) => {
      const percentage = d.amount / total;
      const angle = percentage * 360;
      const startAngle = currentAngle;
      const endAngle = currentAngle + angle - 1;
      currentAngle += angle;
      return {
        ...d,
        percentage,
        startAngle,
        endAngle: Math.min(endAngle, startAngle + 359),
      };
    });
  }, [data]);

  const radius = (size - strokeWidth) / 2;
  const center = size / 2;

  if (chartData.length === 0) {
    return (
      <View style={[styles.container, { width: size, height: size }]}>
        <Svg width={size} height={size}>
          <Circle
            cx={center}
            cy={center}
            r={radius}
            stroke={theme.border}
            strokeWidth={strokeWidth}
            fill="none"
            opacity={0.3}
          />
        </Svg>
        <View style={styles.centerContent}>
          <ThemedText type="caption" style={{ color: theme.textSecondary }}>
            No data
          </ThemedText>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={theme.backgroundSecondary}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <G rotation="-90" origin={`${center}, ${center}`}>
          {chartData.map((segment, index) => (
            <Path
              key={index}
              d={describeArc(center, center, radius, segment.startAngle, segment.endAngle)}
              stroke={segment.color}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              fill="none"
            />
          ))}
        </G>
      </Svg>
      {(centerLabel || centerValue) ? (
        <View style={styles.centerContent}>
          {centerValue ? (
            <ThemedText type="h3" style={{ textAlign: "center" }}>
              {centerValue}
            </ThemedText>
          ) : null}
          {centerLabel ? (
            <ThemedText type="caption" style={{ color: theme.textSecondary, textAlign: "center" }}>
              {centerLabel}
            </ThemedText>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

export function CategoryLegend({ data }: { data: CategoryData[] }) {
  const { theme } = useTheme();
  const total = data.reduce((sum, d) => sum + d.amount, 0);

  return (
    <View style={styles.legend}>
      {data.map((item, index) => {
        const percentage = total > 0 ? ((item.amount / total) * 100).toFixed(0) : 0;
        return (
          <View key={index} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: item.color }]} />
            <ThemedText type="small" style={styles.legendLabel}>
              {item.name}
            </ThemedText>
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              {percentage}%
            </ThemedText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: "center",
    alignItems: "center",
  },
  centerContent: {
    position: "absolute",
    justifyContent: "center",
    alignItems: "center",
  },
  legend: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingHorizontal: Spacing.sm,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendLabel: {
    textTransform: "capitalize",
  },
});
