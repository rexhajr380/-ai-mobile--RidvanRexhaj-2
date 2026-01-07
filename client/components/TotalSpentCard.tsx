import React from "react";
import { StyleSheet, View } from "react-native";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";

interface TotalSpentCardProps {
  amount: number;
  month: string;
}

export function TotalSpentCard({ amount, month }: TotalSpentCardProps) {
  const { theme } = useTheme();

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.primary },
      ]}
    >
      <ThemedText type="small" style={styles.label}>
        Total Spent
      </ThemedText>
      <ThemedText type="h1" style={styles.amount}>
        ${amount.toFixed(2)}
      </ThemedText>
      <ThemedText type="small" style={styles.period}>
        {month}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: Spacing.xl,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.xl,
  },
  label: {
    color: "rgba(255, 255, 255, 0.8)",
    marginBottom: Spacing.xs,
  },
  amount: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  period: {
    color: "rgba(255, 255, 255, 0.8)",
    marginTop: Spacing.xs,
  },
});
