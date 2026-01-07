import React, { useState, useCallback } from "react";
import { View, StyleSheet, ScrollView, Pressable, ActivityIndicator, RefreshControl } from "react-native";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { ThemedText } from "@/components/ThemedText";
import { GlassCard } from "@/components/GlassCard";
import { useTheme } from "@/hooks/useTheme";
import { useData } from "@/context/DataContext";
import { Spacing, BorderRadius } from "@/constants/theme";
import { getApiUrl, apiRequest } from "@/lib/query-client";

interface InsightData {
  summary: string;
  tips: string[];
  status: "on_track" | "caution" | "over_budget";
}

export default function InsightsScreen() {
  const { theme } = useTheme();
  const { expenses, settings } = useData();
  const tabBarHeight = useBottomTabBarHeight();
  const [insights, setInsights] = useState<InsightData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const currentMonth = new Date();
  const monthExpenses = expenses.filter((e) => {
    const expenseDate = new Date(e.date);
    return (
      expenseDate.getMonth() === currentMonth.getMonth() &&
      expenseDate.getFullYear() === currentMonth.getFullYear()
    );
  });

  const fetchInsights = useCallback(async () => {
    setLoading(true);
    setError(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    try {
      const url = new URL("/api/spending-insights", getApiUrl()).toString();
      const response = await apiRequest("POST", url, {
        expenses: monthExpenses.map((e) => ({
          amount: e.amount,
          category: e.category,
          date: e.date,
        })),
        monthlyBudget: settings.monthlyBudget,
        currency: settings.currency === "USD" ? "$" : settings.currency,
      });

      if (!response.ok) {
        throw new Error("Failed to get insights");
      }

      const data = await response.json();
      setInsights(data);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err: any) {
      setError(err.message || "Failed to generate insights");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [monthExpenses, settings]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchInsights();
  }, [fetchInsights]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "on_track":
        return theme.primary;
      case "caution":
        return "#F59E0B";
      case "over_budget":
        return theme.danger;
      default:
        return theme.textSecondary;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "on_track":
        return "check-circle";
      case "caution":
        return "alert-circle";
      case "over_budget":
        return "alert-triangle";
      default:
        return "info";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "on_track":
        return "On Track";
      case "caution":
        return "Caution";
      case "over_budget":
        return "Over Budget";
      default:
        return "Unknown";
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: tabBarHeight + Spacing.xl },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <Animated.View entering={FadeIn.duration(400)}>
          <GlassCard style={styles.introCard}>
            <View style={styles.introHeader}>
              <View
                style={[
                  styles.iconContainer,
                  { backgroundColor: theme.primary + "20" },
                ]}
              >
                <Feather name="zap" size={24} color={theme.primary} />
              </View>
              <View style={styles.introText}>
                <ThemedText type="h3">AI Budget Insights</ThemedText>
                <ThemedText
                  type="caption"
                  style={{ color: theme.textSecondary }}
                >
                  Get personalized advice based on your spending
                </ThemedText>
              </View>
            </View>

            <Pressable
              onPress={fetchInsights}
              disabled={loading}
              style={({ pressed }) => [
                styles.generateButton,
                {
                  backgroundColor: theme.primary,
                  opacity: pressed || loading ? 0.8 : 1,
                },
              ]}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <>
                  <Feather name="refresh-cw" size={18} color="#FFFFFF" />
                  <ThemedText type="body" style={styles.buttonText}>
                    {insights ? "Refresh Insights" : "Generate Insights"}
                  </ThemedText>
                </>
              )}
            </Pressable>
          </GlassCard>
        </Animated.View>

        {error ? (
          <Animated.View entering={FadeInDown.duration(400).delay(100)}>
            <GlassCard style={styles.errorCard}>
              <View style={styles.errorContent}>
                <Feather name="alert-circle" size={24} color={theme.danger} />
                <ThemedText type="body" style={{ color: theme.danger, marginLeft: Spacing.sm }}>
                  {error}
                </ThemedText>
              </View>
            </GlassCard>
          </Animated.View>
        ) : null}

        {insights ? (
          <>
            <Animated.View entering={FadeInDown.duration(400).delay(150)}>
              <GlassCard style={styles.statusCard}>
                <View style={styles.statusHeader}>
                  <Feather
                    name={getStatusIcon(insights.status) as any}
                    size={28}
                    color={getStatusColor(insights.status)}
                  />
                  <ThemedText
                    type="h3"
                    style={[
                      styles.statusLabel,
                      { color: getStatusColor(insights.status) },
                    ]}
                  >
                    {getStatusLabel(insights.status)}
                  </ThemedText>
                </View>
                <ThemedText type="body" style={{ color: theme.text }}>
                  {insights.summary}
                </ThemedText>
              </GlassCard>
            </Animated.View>

            <Animated.View entering={FadeInDown.duration(400).delay(200)}>
              <ThemedText type="h3" style={styles.sectionTitle}>
                Personalized Tips
              </ThemedText>
              {insights.tips.map((tip, index) => (
                <GlassCard key={index} style={styles.tipCard}>
                  <View style={styles.tipContent}>
                    <View
                      style={[
                        styles.tipNumber,
                        { backgroundColor: theme.primary + "20" },
                      ]}
                    >
                      <ThemedText
                        type="caption"
                        style={{ color: theme.primary, fontWeight: "700" }}
                      >
                        {index + 1}
                      </ThemedText>
                    </View>
                    <ThemedText type="body" style={styles.tipText}>
                      {tip}
                    </ThemedText>
                  </View>
                </GlassCard>
              ))}
            </Animated.View>
          </>
        ) : !loading ? (
          <Animated.View entering={FadeInDown.duration(400).delay(100)}>
            <GlassCard style={styles.emptyCard}>
              <Feather
                name="bar-chart-2"
                size={48}
                color={theme.textSecondary}
              />
              <ThemedText
                type="body"
                style={[styles.emptyText, { color: theme.textSecondary }]}
              >
                Tap the button above to get AI-powered insights about your
                spending habits
              </ThemedText>
            </GlassCard>
          </Animated.View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  introCard: {
    padding: Spacing.lg,
    gap: Spacing.lg,
  },
  introHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    justifyContent: "center",
    alignItems: "center",
  },
  introText: {
    flex: 1,
    gap: Spacing.xs,
  },
  generateButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.sm,
    minHeight: 48,
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
  errorCard: {
    padding: Spacing.lg,
  },
  errorContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  statusCard: {
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  statusHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  statusLabel: {
    fontWeight: "700",
  },
  sectionTitle: {
    marginTop: Spacing.md,
    marginBottom: Spacing.xs,
  },
  tipCard: {
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  tipContent: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.md,
  },
  tipNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  tipText: {
    flex: 1,
    lineHeight: 22,
  },
  emptyCard: {
    padding: Spacing.xl,
    alignItems: "center",
    gap: Spacing.md,
  },
  emptyText: {
    textAlign: "center",
    lineHeight: 22,
  },
});
