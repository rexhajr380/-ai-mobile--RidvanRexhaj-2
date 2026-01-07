import React from "react";
import { StyleSheet, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, CategoryColors, CategoryIcons } from "@/constants/theme";

interface SpendingBreakdownCardProps {
  category: string;
  amount: number;
  percentage: number;
}

export function SpendingBreakdownCard({
  category,
  amount,
  percentage,
}: SpendingBreakdownCardProps) {
  const { theme } = useTheme();
  const categoryColor = CategoryColors[category.toLowerCase()] || CategoryColors.other;
  const categoryIcon = CategoryIcons[category.toLowerCase()] || CategoryIcons.other;

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.backgroundDefault },
      ]}
    >
      <View
        style={[
          styles.iconContainer,
          { backgroundColor: categoryColor + "20" },
        ]}
      >
        <Feather
          name={categoryIcon as any}
          size={18}
          color={categoryColor}
        />
      </View>
      <ThemedText type="small" style={styles.category} numberOfLines={1}>
        {category.charAt(0).toUpperCase() + category.slice(1)}
      </ThemedText>
      <ThemedText type="body" style={styles.amount}>
        ${amount.toFixed(0)}
      </ThemedText>
      <View style={styles.progressContainer}>
        <View
          style={[
            styles.progressBar,
            { backgroundColor: theme.backgroundSecondary },
          ]}
        >
          <View
            style={[
              styles.progressFill,
              {
                backgroundColor: categoryColor,
                width: `${Math.min(percentage, 100)}%`,
              },
            ]}
          />
        </View>
        <ThemedText
          type="caption"
          style={[styles.percentage, { color: theme.textSecondary }]}
        >
          {percentage.toFixed(0)}%
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    margin: Spacing.xs,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.sm,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  category: {
    fontWeight: "500",
    marginBottom: Spacing.xs,
  },
  amount: {
    fontWeight: "600",
    marginBottom: Spacing.sm,
  },
  progressContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  progressBar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    marginRight: Spacing.sm,
  },
  progressFill: {
    height: "100%",
    borderRadius: 2,
  },
  percentage: {
    width: 32,
    textAlign: "right",
  },
});
