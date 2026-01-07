import React, { useEffect } from "react";
import { View, StyleSheet } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Stop } from "react-native-svg";
import Animated, {
  useSharedValue,
  useAnimatedProps,
  withTiming,
  withDelay,
  interpolate,
  Easing,
} from "react-native-reanimated";
import { useTheme } from "@/hooks/useTheme";
import { ThemedText } from "@/components/ThemedText";
import { Spacing } from "@/constants/theme";

interface BudgetGaugeProps {
  spent: number;
  budget: number;
  size?: number;
  strokeWidth?: number;
}

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export function BudgetGauge({ spent, budget, size = 200, strokeWidth = 16 }: BudgetGaugeProps) {
  const { theme } = useTheme();
  const progress = useSharedValue(0);

  const percentage = budget > 0 ? Math.min((spent / budget) * 100, 100) : 0;
  const remaining = Math.max(budget - spent, 0);
  const isOverBudget = spent > budget;

  useEffect(() => {
    progress.value = 0;
    progress.value = withDelay(
      200,
      withTiming(percentage / 100, { duration: 1200, easing: Easing.out(Easing.cubic) })
    );
  }, [spent, budget]);

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;
  const arcLength = circumference * 0.75;

  const animatedProps = useAnimatedProps(() => {
    const strokeDashoffset = arcLength - arcLength * progress.value;
    return {
      strokeDashoffset,
    };
  });

  const getColor = () => {
    if (isOverBudget) return theme.danger;
    if (percentage > 80) return theme.warning;
    return theme.primary;
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        <Defs>
          <LinearGradient id="gaugeGradient" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor={getColor()} stopOpacity="1" />
            <Stop offset="100%" stopColor={getColor()} stopOpacity="0.6" />
          </LinearGradient>
        </Defs>
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={theme.backgroundSecondary}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${arcLength} ${circumference - arcLength}`}
          transform={`rotate(135 ${center} ${center})`}
        />
        <AnimatedCircle
          cx={center}
          cy={center}
          r={radius}
          stroke="url(#gaugeGradient)"
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${arcLength} ${circumference - arcLength}`}
          transform={`rotate(135 ${center} ${center})`}
          animatedProps={animatedProps}
        />
      </Svg>
      <View style={styles.centerContent}>
        <ThemedText
          type="h1"
          style={[styles.spentValue, { color: getColor() }]}
        >
          {formatCurrency(spent)}
        </ThemedText>
        <ThemedText type="small" style={{ color: theme.textSecondary }}>
          of {formatCurrency(budget)} budget
        </ThemedText>
        {isOverBudget ? (
          <View style={[styles.statusBadge, { backgroundColor: theme.danger + "20" }]}>
            <ThemedText type="caption" style={{ color: theme.danger }}>
              Over budget by {formatCurrency(spent - budget)}
            </ThemedText>
          </View>
        ) : (
          <View style={[styles.statusBadge, { backgroundColor: theme.primary + "20" }]}>
            <ThemedText type="caption" style={{ color: theme.primary }}>
              {formatCurrency(remaining)} remaining
            </ThemedText>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: "center",
    alignItems: "center",
    alignSelf: "center",
  },
  centerContent: {
    position: "absolute",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
  },
  spentValue: {
    fontSize: 32,
    fontWeight: "700",
  },
  statusBadge: {
    marginTop: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: 12,
  },
});
