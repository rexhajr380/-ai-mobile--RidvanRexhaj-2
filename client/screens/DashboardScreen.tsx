import React, { useMemo } from "react";
import { View, StyleSheet, ScrollView, RefreshControl, Pressable } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import Animated, { FadeInDown, FadeInRight } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { ThemedText } from "@/components/ThemedText";
import { GlassCard } from "@/components/GlassCard";
import { ExpenseCard } from "@/components/ExpenseCard";
import { FloatingActionButton } from "@/components/FloatingActionButton";
import { BudgetGauge } from "@/components/charts/BudgetGauge";
import { SpendingChart } from "@/components/charts/SpendingChart";
import { CategoryDonut, CategoryLegend } from "@/components/charts/CategoryDonut";
import { useTheme } from "@/hooks/useTheme";
import { useData } from "@/context/DataContext";
import { Spacing, BorderRadius, CategoryColors } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

function InsightCard({ 
  icon, 
  label, 
  value, 
  trend, 
  trendUp 
}: { 
  icon: string; 
  label: string; 
  value: string; 
  trend?: string; 
  trendUp?: boolean;
}) {
  const { theme } = useTheme();
  
  return (
    <View style={[styles.insightCard, { backgroundColor: theme.backgroundSecondary }]}>
      <View style={[styles.insightIcon, { backgroundColor: theme.primary + "20" }]}>
        <Feather name={icon as any} size={18} color={theme.primary} />
      </View>
      <View style={styles.insightContent}>
        <ThemedText type="caption" style={{ color: theme.textSecondary }}>
          {label}
        </ThemedText>
        <ThemedText type="h4">{value}</ThemedText>
        {trend ? (
          <View style={styles.trendContainer}>
            <Feather 
              name={trendUp ? "trending-up" : "trending-down"} 
              size={12} 
              color={trendUp ? theme.danger : theme.success} 
            />
            <ThemedText 
              type="caption" 
              style={{ color: trendUp ? theme.danger : theme.success, marginLeft: 4 }}
            >
              {trend}
            </ThemedText>
          </View>
        ) : null}
      </View>
    </View>
  );
}

export default function DashboardScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { 
    expenses, 
    loading, 
    fetchExpenses, 
    getMonthlyTotal, 
    getCategoryBreakdown,
    getDailyTotals,
    getWeeklyComparison,
    settings,
  } = useData();

  const currentDate = new Date();
  const monthName = currentDate.toLocaleString("default", { month: "long", year: "numeric" });
  const monthlyTotal = getMonthlyTotal();
  const categoryBreakdown = getCategoryBreakdown();
  const dailyTotals = getDailyTotals();
  const weeklyComparison = getWeeklyComparison();
  const recentExpenses = expenses.slice(0, 3);

  const categoryChartData = useMemo(() => {
    return categoryBreakdown.slice(0, 5).map((item) => ({
      name: item.category,
      amount: item.amount,
      color: CategoryColors[item.category] || CategoryColors.other,
    }));
  }, [categoryBreakdown]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: settings.currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const handleAddExpense = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    navigation.navigate("AddExpense");
  };

  const handleExpensePress = (expenseId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate("AddExpense", { expenseId });
  };

  const avgDaily = dailyTotals.length > 0
    ? dailyTotals.reduce((sum, d) => sum + d.value, 0) / dailyTotals.length
    : 0;

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: headerHeight + Spacing.md,
          paddingBottom: tabBarHeight + Spacing.fabSize + Spacing["2xl"],
          paddingHorizontal: Spacing.lg,
        }}
        refreshControl={
          <RefreshControl 
            refreshing={loading} 
            onRefresh={fetchExpenses}
            tintColor={theme.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeInDown.duration(400).delay(0)}>
          <GlassCard gradient style={styles.budgetCard}>
            <ThemedText type="small" style={[styles.monthLabel, { color: theme.textSecondary }]}>
              {monthName}
            </ThemedText>
            <BudgetGauge 
              spent={monthlyTotal} 
              budget={settings.monthlyBudget} 
              size={220}
              strokeWidth={18}
            />
          </GlassCard>
        </Animated.View>

        <Animated.View 
          entering={FadeInDown.duration(400).delay(100)}
          style={styles.insightsRow}
        >
          <InsightCard
            icon="dollar-sign"
            label="Daily Average"
            value={formatCurrency(avgDaily)}
          />
          <InsightCard
            icon="trending-up"
            label="This Week"
            value={formatCurrency(weeklyComparison.current)}
            trend={weeklyComparison.percentageChange !== 0 
              ? `${Math.abs(weeklyComparison.percentageChange).toFixed(0)}%`
              : undefined
            }
            trendUp={weeklyComparison.percentageChange > 0}
          />
        </Animated.View>

        {dailyTotals.some(d => d.value > 0) ? (
          <Animated.View entering={FadeInDown.duration(400).delay(200)}>
            <GlassCard style={styles.chartCard}>
              <View style={styles.cardHeader}>
                <ThemedText type="h4">Spending Trend</ThemedText>
                <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                  Last 7 days
                </ThemedText>
              </View>
              <SpendingChart data={dailyTotals} height={160} />
            </GlassCard>
          </Animated.View>
        ) : null}

        {categoryChartData.length > 0 ? (
          <Animated.View entering={FadeInDown.duration(400).delay(300)}>
            <GlassCard style={styles.chartCard}>
              <View style={styles.cardHeader}>
                <ThemedText type="h4">By Category</ThemedText>
              </View>
              <View style={styles.donutContainer}>
                <CategoryDonut 
                  data={categoryChartData} 
                  size={140}
                  strokeWidth={20}
                  centerValue={formatCurrency(monthlyTotal)}
                  centerLabel="Total"
                />
              </View>
              <CategoryLegend data={categoryChartData} />
            </GlassCard>
          </Animated.View>
        ) : null}

        {recentExpenses.length > 0 ? (
          <Animated.View entering={FadeInDown.duration(400).delay(400)}>
            <View style={styles.sectionHeader}>
              <ThemedText type="h4">Recent</ThemedText>
              <Pressable 
                onPress={() => navigation.navigate("MainTabs", { screen: "ExpensesTab" } as any)}
                hitSlop={8}
              >
                <ThemedText type="small" style={{ color: theme.primary }}>
                  See All
                </ThemedText>
              </Pressable>
            </View>
            {recentExpenses.map((expense, index) => (
              <Animated.View 
                key={expense.id} 
                entering={FadeInRight.duration(300).delay(450 + index * 50)}
              >
                <ExpenseCard
                  id={expense.id}
                  amount={expense.amount}
                  category={expense.category}
                  note={expense.note}
                  date={expense.date}
                  onPress={() => handleExpensePress(expense.id)}
                />
              </Animated.View>
            ))}
          </Animated.View>
        ) : (
          <Animated.View 
            entering={FadeInDown.duration(400).delay(200)}
            style={styles.emptyState}
          >
            <View style={[styles.emptyIcon, { backgroundColor: theme.backgroundSecondary }]}>
              <Feather name="inbox" size={40} color={theme.textSecondary} />
            </View>
            <ThemedText type="body" style={[styles.emptyText, { color: theme.textSecondary }]}>
              No expenses yet
            </ThemedText>
            <ThemedText type="small" style={[styles.emptySubtext, { color: theme.textSecondary }]}>
              Start tracking by tapping the + button
            </ThemedText>
          </Animated.View>
        )}
      </ScrollView>

      <FloatingActionButton
        onPress={handleAddExpense}
        bottomOffset={tabBarHeight}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  budgetCard: {
    alignItems: "center",
    paddingVertical: Spacing.xl,
  },
  monthLabel: {
    marginBottom: Spacing.sm,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  insightsRow: {
    flexDirection: "row",
    gap: Spacing.md,
    marginTop: Spacing.lg,
  },
  insightCard: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    gap: Spacing.sm,
  },
  insightIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  insightContent: {
    flex: 1,
  },
  trendContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 2,
  },
  chartCard: {
    marginTop: Spacing.lg,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  donutContainer: {
    alignItems: "center",
    marginVertical: Spacing.sm,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: Spacing.xl,
    marginBottom: Spacing.md,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: Spacing["3xl"],
  },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.lg,
  },
  emptyText: {
    marginBottom: Spacing.sm,
  },
  emptySubtext: {
    textAlign: "center",
  },
});
