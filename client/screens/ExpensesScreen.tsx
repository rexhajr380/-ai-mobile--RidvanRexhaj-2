import React, { useState, useCallback } from "react";
import { View, StyleSheet, FlatList, RefreshControl, Alert } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { ThemedText } from "@/components/ThemedText";
import { ExpenseCard } from "@/components/ExpenseCard";
import { FloatingActionButton } from "@/components/FloatingActionButton";
import { useTheme } from "@/hooks/useTheme";
import { useData, Expense } from "@/context/DataContext";
import { Spacing } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";
import {
  Gesture,
  GestureDetector,
} from "react-native-gesture-handler";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  runOnJS,
} from "react-native-reanimated";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface GroupedExpenses {
  title: string;
  data: Expense[];
}

function SwipeableExpenseCard({
  expense,
  onPress,
  onDelete,
}: {
  expense: Expense;
  onPress: () => void;
  onDelete: () => void;
}) {
  const { theme } = useTheme();
  const translateX = useSharedValue(0);

  const pan = Gesture.Pan()
    .onUpdate((event) => {
      if (event.translationX < 0) {
        translateX.value = Math.max(event.translationX, -100);
      }
    })
    .onEnd((event) => {
      if (event.translationX < -60) {
        runOnJS(onDelete)();
      }
      translateX.value = withSpring(0);
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  return (
    <View style={styles.swipeableContainer}>
      <View style={[styles.deleteBackground, { backgroundColor: theme.danger }]}>
        <Feather name="trash-2" size={20} color="#FFFFFF" />
      </View>
      <GestureDetector gesture={pan}>
        <Animated.View style={animatedStyle}>
          <ExpenseCard
            id={expense.id}
            amount={expense.amount}
            category={expense.category}
            note={expense.note}
            date={expense.date}
            onPress={onPress}
          />
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

export default function ExpensesScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const tabBarHeight = useBottomTabBarHeight();
  const { expenses, loading, fetchExpenses, deleteExpense } = useData();

  const handleAddExpense = () => {
    navigation.navigate("AddExpense");
  };

  const handleExpensePress = (expenseId: string) => {
    navigation.navigate("AddExpense", { expenseId });
  };

  const handleDeleteExpense = useCallback(
    (expenseId: string) => {
      Alert.alert(
        "Delete Expense",
        "Are you sure you want to delete this expense?",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Delete",
            style: "destructive",
            onPress: async () => {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              await deleteExpense(expenseId);
            },
          },
        ]
      );
    },
    [deleteExpense]
  );

  const groupExpensesByDate = useCallback((expenseList: Expense[]): GroupedExpenses[] => {
    const groups: Record<string, Expense[]> = {};
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    expenseList.forEach((expense) => {
      const expenseDate = new Date(expense.date);
      let groupTitle: string;

      if (expenseDate.toDateString() === today.toDateString()) {
        groupTitle = "Today";
      } else if (expenseDate.toDateString() === yesterday.toDateString()) {
        groupTitle = "Yesterday";
      } else {
        groupTitle = expenseDate.toLocaleDateString("en-US", {
          weekday: "long",
          month: "short",
          day: "numeric",
        });
      }

      if (!groups[groupTitle]) {
        groups[groupTitle] = [];
      }
      groups[groupTitle].push(expense);
    });

    return Object.entries(groups).map(([title, data]) => ({ title, data }));
  }, []);

  const groupedExpenses = groupExpensesByDate(expenses);

  const renderExpense = ({ item }: { item: Expense }) => (
    <SwipeableExpenseCard
      expense={item}
      onPress={() => handleExpensePress(item.id)}
      onDelete={() => handleDeleteExpense(item.id)}
    />
  );

  const renderSectionHeader = ({ section }: { section: GroupedExpenses }) => (
    <ThemedText
      type="small"
      style={[styles.sectionHeader, { color: theme.textSecondary }]}
    >
      {section.title}
    </ThemedText>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
      {expenses.length > 0 ? (
        <FlatList
          data={expenses}
          keyExtractor={(item) => item.id}
          renderItem={renderExpense}
          contentContainerStyle={{
            paddingTop: Spacing.lg,
            paddingBottom: tabBarHeight + Spacing.fabSize + Spacing["2xl"],
            paddingHorizontal: Spacing.lg,
          }}
          refreshControl={
            <RefreshControl refreshing={loading} onRefresh={fetchExpenses} />
          }
          showsVerticalScrollIndicator={false}
        />
      ) : (
        <View style={styles.emptyState}>
          <Feather
            name="inbox"
            size={64}
            color={theme.textSecondary}
            style={styles.emptyIcon}
          />
          <ThemedText type="h4" style={[styles.emptyText, { color: theme.textSecondary }]}>
            No expenses yet
          </ThemedText>
          <ThemedText type="body" style={[styles.emptySubtext, { color: theme.textSecondary }]}>
            Start tracking your spending by adding your first expense
          </ThemedText>
        </View>
      )}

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
  sectionHeader: {
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  swipeableContainer: {
    position: "relative",
    marginBottom: Spacing.sm,
  },
  deleteBackground: {
    position: "absolute",
    right: 0,
    top: 0,
    bottom: Spacing.sm,
    width: 80,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 12,
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing["2xl"],
  },
  emptyIcon: {
    marginBottom: Spacing.lg,
  },
  emptyText: {
    marginBottom: Spacing.sm,
    textAlign: "center",
  },
  emptySubtext: {
    textAlign: "center",
  },
});
