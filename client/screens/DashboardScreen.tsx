import React from "react";
import { View, StyleSheet, ScrollView, RefreshControl, FlatList } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { ThemedText } from "@/components/ThemedText";
import { TotalSpentCard } from "@/components/TotalSpentCard";
import { SpendingBreakdownCard } from "@/components/SpendingBreakdownCard";
import { ExpenseCard } from "@/components/ExpenseCard";
import { FloatingActionButton } from "@/components/FloatingActionButton";
import { useTheme } from "@/hooks/useTheme";
import { useData } from "@/context/DataContext";
import { Spacing } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function DashboardScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { expenses, loading, fetchExpenses, getMonthlyTotal, getCategoryBreakdown } = useData();

  const currentDate = new Date();
  const monthName = currentDate.toLocaleString("default", { month: "long", year: "numeric" });
  const monthlyTotal = getMonthlyTotal();
  const categoryBreakdown = getCategoryBreakdown();
  const recentExpenses = expenses.slice(0, 5);

  const handleAddExpense = () => {
    navigation.navigate("AddExpense");
  };

  const handleExpensePress = (expenseId: string) => {
    navigation.navigate("AddExpense", { expenseId });
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: headerHeight + Spacing.lg,
          paddingBottom: tabBarHeight + Spacing.fabSize + Spacing["2xl"],
          paddingHorizontal: Spacing.lg,
        }}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={fetchExpenses} />
        }
        showsVerticalScrollIndicator={false}
      >
        <TotalSpentCard amount={monthlyTotal} month={monthName} />

        {categoryBreakdown.length > 0 ? (
          <>
            <ThemedText type="h4" style={styles.sectionTitle}>
              Spending by Category
            </ThemedText>
            <View style={styles.breakdownGrid}>
              {categoryBreakdown.slice(0, 4).map((item) => (
                <SpendingBreakdownCard
                  key={item.category}
                  category={item.category}
                  amount={item.amount}
                  percentage={item.percentage}
                />
              ))}
            </View>
          </>
        ) : null}

        {recentExpenses.length > 0 ? (
          <>
            <ThemedText type="h4" style={styles.sectionTitle}>
              Recent Expenses
            </ThemedText>
            {recentExpenses.map((expense) => (
              <ExpenseCard
                key={expense.id}
                id={expense.id}
                amount={expense.amount}
                category={expense.category}
                note={expense.note}
                date={expense.date}
                onPress={() => handleExpensePress(expense.id)}
              />
            ))}
          </>
        ) : (
          <View style={styles.emptyState}>
            <ThemedText type="body" style={[styles.emptyText, { color: theme.textSecondary }]}>
              No expenses yet this month
            </ThemedText>
            <ThemedText type="small" style={[styles.emptySubtext, { color: theme.textSecondary }]}>
              Tap the + button to add your first expense
            </ThemedText>
          </View>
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
  sectionTitle: {
    marginTop: Spacing.lg,
    marginBottom: Spacing.md,
  },
  breakdownGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginHorizontal: -Spacing.xs,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: Spacing["3xl"],
  },
  emptyText: {
    marginBottom: Spacing.sm,
  },
  emptySubtext: {
    textAlign: "center",
  },
});
