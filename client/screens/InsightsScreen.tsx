import React, { useState, useCallback } from "react";
import { View, StyleSheet, ScrollView, Pressable, ActivityIndicator, RefreshControl } from "react-native";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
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
  const { theme, isDark } = useTheme();
  const { expenses, settings, getMonthlyTotal } = useData();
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

  const monthlyTotal = getMonthlyTotal();
  const budgetPercentage = Math.min((monthlyTotal / settings.monthlyBudget) * 100, 100);
  const remainingBudget = Math.max(settings.monthlyBudget - monthlyTotal, 0);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: settings.currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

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

  const getProgressColor = () => {
    if (budgetPercentage >= 100) return theme.danger;
    if (budgetPercentage >= 75) return "#F59E0B";
    return theme.primary;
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
          <GlassCard gradient style={styles.heroCard}>
            <View style={styles.heroHeader}>
              <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                {currentMonth.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
              </ThemedText>
              <View style={[styles.statusBadge, { backgroundColor: getProgressColor() + "20" }]}>
                <View style={[styles.statusDot, { backgroundColor: getProgressColor() }]} />
                <ThemedText type="caption" style={{ color: getProgressColor(), fontWeight: "600" }}>
                  {budgetPercentage >= 100 ? "Over Budget" : budgetPercentage >= 75 ? "Caution" : "On Track"}
                </ThemedText>
              </View>
            </View>

            <View style={styles.heroStats}>
              <View style={styles.heroMainStat}>
                <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                  Spent
                </ThemedText>
                <ThemedText type="h1" style={{ color: theme.text }}>
                  {formatCurrency(monthlyTotal)}
                </ThemedText>
                <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                  of {formatCurrency(settings.monthlyBudget)} budget
                </ThemedText>
              </View>
            </View>

            <View style={styles.progressContainer}>
              <View style={[styles.progressTrack, { backgroundColor: theme.border }]}>
                <Animated.View 
                  style={[
                    styles.progressFill, 
                    { 
                      width: `${budgetPercentage}%`,
                      backgroundColor: getProgressColor(),
                    }
                  ]} 
                />
              </View>
              <View style={styles.progressLabels}>
                <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                  {budgetPercentage.toFixed(0)}% used
                </ThemedText>
                <ThemedText type="caption" style={{ color: theme.primary }}>
                  {formatCurrency(remainingBudget)} left
                </ThemedText>
              </View>
            </View>
          </GlassCard>
        </Animated.View>

        <Animated.View entering={FadeInDown.duration(400).delay(100)}>
          <View style={styles.metricsGrid}>
            <GlassCard style={styles.metricCard}>
              <Feather name="shopping-bag" size={20} color={theme.primary} />
              <ThemedText type="h3" style={{ marginTop: Spacing.sm }}>
                {monthExpenses.length}
              </ThemedText>
              <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                Transactions
              </ThemedText>
            </GlassCard>
            <GlassCard style={styles.metricCard}>
              <Feather name="trending-up" size={20} color="#F59E0B" />
              <ThemedText type="h3" style={{ marginTop: Spacing.sm }}>
                {formatCurrency(monthExpenses.length > 0 ? monthlyTotal / monthExpenses.length : 0)}
              </ThemedText>
              <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                Avg Expense
              </ThemedText>
            </GlassCard>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.duration(400).delay(200)}>
          <GlassCard style={styles.aiCard}>
            <View style={styles.aiHeader}>
              <LinearGradient
                colors={[theme.primary, "#3B82F6"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.aiIconContainer}
              >
                <Feather name="zap" size={20} color="#FFFFFF" />
              </LinearGradient>
              <View style={styles.aiHeaderText}>
                <ThemedText type="h4">AI Budget Advisor</ThemedText>
                <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                  Personalized spending insights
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
                  <Feather name="refresh-cw" size={16} color="#FFFFFF" />
                  <ThemedText type="body" style={styles.buttonText}>
                    {insights ? "Refresh Insights" : "Get AI Advice"}
                  </ThemedText>
                </>
              )}
            </Pressable>
          </GlassCard>
        </Animated.View>

        {error ? (
          <Animated.View entering={FadeInDown.duration(400).delay(250)}>
            <GlassCard style={styles.errorCard}>
              <View style={styles.errorContent}>
                <Feather name="alert-circle" size={20} color={theme.danger} />
                <ThemedText type="body" style={{ color: theme.danger, marginLeft: Spacing.sm, flex: 1 }}>
                  {error}
                </ThemedText>
              </View>
            </GlassCard>
          </Animated.View>
        ) : null}

        {insights ? (
          <>
            <Animated.View entering={FadeInDown.duration(400).delay(300)}>
              <GlassCard style={styles.statusCard}>
                <View style={styles.statusHeader}>
                  <View style={[styles.statusIconContainer, { backgroundColor: getStatusColor(insights.status) + "20" }]}>
                    <Feather
                      name={getStatusIcon(insights.status) as any}
                      size={24}
                      color={getStatusColor(insights.status)}
                    />
                  </View>
                  <View style={styles.statusContent}>
                    <ThemedText
                      type="h4"
                      style={{ color: getStatusColor(insights.status) }}
                    >
                      {getStatusLabel(insights.status)}
                    </ThemedText>
                    <ThemedText type="body" style={{ color: theme.text, marginTop: Spacing.xs }}>
                      {insights.summary}
                    </ThemedText>
                  </View>
                </View>
              </GlassCard>
            </Animated.View>

            <Animated.View entering={FadeInDown.duration(400).delay(350)}>
              <ThemedText type="h4" style={styles.sectionTitle}>
                Personalized Tips
              </ThemedText>
              {insights.tips.map((tip, index) => (
                <GlassCard key={index} style={styles.tipCard}>
                  <View style={styles.tipContent}>
                    <View
                      style={[
                        styles.tipNumber,
                        { backgroundColor: theme.primary + "15" },
                      ]}
                    >
                      <ThemedText
                        type="small"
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
          <Animated.View entering={FadeInDown.duration(400).delay(300)}>
            <GlassCard style={styles.emptyCard}>
              <View style={[styles.emptyIcon, { backgroundColor: theme.primary + "15" }]}>
                <Feather name="cpu" size={32} color={theme.primary} />
              </View>
              <ThemedText type="h4" style={{ marginTop: Spacing.md }}>
                Ready to Analyze
              </ThemedText>
              <ThemedText
                type="body"
                style={[styles.emptyText, { color: theme.textSecondary }]}
              >
                Tap "Get AI Advice" to receive personalized insights about your spending habits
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
  heroCard: {
    padding: Spacing.lg,
  },
  heroHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
    gap: 6,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  heroStats: {
    alignItems: "center",
    paddingVertical: Spacing.md,
  },
  heroMainStat: {
    alignItems: "center",
  },
  progressContainer: {
    marginTop: Spacing.lg,
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 4,
  },
  progressLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: Spacing.sm,
  },
  metricsGrid: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  metricCard: {
    flex: 1,
    padding: Spacing.md,
    alignItems: "center",
  },
  aiCard: {
    padding: Spacing.lg,
  },
  aiHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  aiIconContainer: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    justifyContent: "center",
    alignItems: "center",
  },
  aiHeaderText: {
    flex: 1,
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
    padding: Spacing.md,
  },
  errorContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  statusCard: {
    padding: Spacing.lg,
  },
  statusHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.md,
  },
  statusIconContainer: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    justifyContent: "center",
    alignItems: "center",
  },
  statusContent: {
    flex: 1,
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
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyText: {
    textAlign: "center",
    lineHeight: 22,
    marginTop: Spacing.sm,
  },
});
