import React, { useState, useCallback, useMemo } from "react";
import { View, StyleSheet, FlatList, RefreshControl, Alert, TextInput, Pressable, SectionList, Platform } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  runOnJS,
  FadeIn,
  FadeOut,
  Layout,
} from "react-native-reanimated";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { ThemedText } from "@/components/ThemedText";
import { ExpenseCard } from "@/components/ExpenseCard";
import { FloatingActionButton } from "@/components/FloatingActionButton";
import { CategoryChip } from "@/components/CategoryChip";
import { useTheme } from "@/hooks/useTheme";
import { useData, Expense } from "@/context/DataContext";
import { Spacing, BorderRadius, CategoryColors } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";
import { SpringPresets } from "@/lib/animations";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface GroupedExpenses {
  title: string;
  data: Expense[];
  total: number;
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
    .activeOffsetX(-10)
    .onUpdate((event) => {
      if (event.translationX < 0) {
        translateX.value = Math.max(event.translationX, -100);
      }
    })
    .onEnd((event) => {
      if (event.translationX < -60) {
        runOnJS(onDelete)();
      }
      translateX.value = withSpring(0, SpringPresets.snappy);
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const deleteOpacity = useAnimatedStyle(() => ({
    opacity: Math.min(Math.abs(translateX.value) / 60, 1),
  }));

  return (
    <Animated.View 
      style={styles.swipeableContainer}
      entering={FadeIn.duration(200)}
      exiting={FadeOut.duration(200)}
      layout={Layout.springify()}
    >
      <Animated.View 
        style={[styles.deleteBackground, { backgroundColor: theme.danger }, deleteOpacity]}
      >
        <Feather name="trash-2" size={20} color="#FFFFFF" />
        <ThemedText type="caption" style={{ color: "#FFFFFF", marginTop: 4 }}>
          Delete
        </ThemedText>
      </Animated.View>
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
    </Animated.View>
  );
}

export default function ExpensesScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const tabBarHeight = useBottomTabBarHeight();
  const { expenses, categories, loading, fetchExpenses, deleteExpense, settings } = useData();
  
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: settings.currency,
      minimumFractionDigits: 2,
    }).format(value);
  };

  const filteredExpenses = useMemo(() => {
    return expenses.filter((expense) => {
      const matchesSearch = searchQuery === "" || 
        expense.note?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        expense.category.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesCategory = !selectedCategory || 
        expense.category.toLowerCase() === selectedCategory.toLowerCase();
      
      return matchesSearch && matchesCategory;
    });
  }, [expenses, searchQuery, selectedCategory]);

  const groupedExpenses = useMemo((): GroupedExpenses[] => {
    const groups: Record<string, Expense[]> = {};
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    filteredExpenses.forEach((expense) => {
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

    return Object.entries(groups).map(([title, data]) => ({
      title,
      data,
      total: data.reduce((sum, e) => sum + e.amount, 0),
    }));
  }, [filteredExpenses]);

  const handleAddExpense = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    navigation.navigate("AddExpense");
  };

  const handleOpenMap = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate("ExpenseMap");
  };

  const expensesWithLocation = useMemo(() => {
    return expenses.filter((e) => e.latitude && e.longitude);
  }, [expenses]);

  const handleExpensePress = (expenseId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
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

  const toggleFilters = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowFilters(!showFilters);
  };

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedCategory(null);
    setShowFilters(false);
  };

  const totalFiltered = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);
  const hasActiveFilters = searchQuery !== "" || selectedCategory !== null;

  const renderSectionHeader = ({ section }: { section: GroupedExpenses }) => (
    <View style={[styles.sectionHeader, { backgroundColor: theme.backgroundRoot }]}>
      <ThemedText type="small" style={[styles.sectionTitle, { color: theme.textSecondary }]}>
        {section.title}
      </ThemedText>
      <ThemedText type="small" style={{ color: theme.primary }}>
        {formatCurrency(section.total)}
      </ThemedText>
    </View>
  );

  const renderExpense = ({ item }: { item: Expense }) => (
    <SwipeableExpenseCard
      expense={item}
      onPress={() => handleExpensePress(item.id)}
      onDelete={() => handleDeleteExpense(item.id)}
    />
  );

  const ListHeader = () => (
    <View style={styles.listHeader}>
      <View style={[styles.summaryCard, { backgroundColor: theme.cardBackground }]}>
        <View style={styles.summaryRow}>
          <View style={styles.summaryItem}>
            <ThemedText type="caption" style={{ color: theme.textSecondary }}>
              Total Expenses
            </ThemedText>
            <ThemedText type="h3" style={{ color: theme.text }}>
              {filteredExpenses.length}
            </ThemedText>
          </View>
          <View style={[styles.summaryDivider, { backgroundColor: theme.border }]} />
          <View style={styles.summaryItem}>
            <ThemedText type="caption" style={{ color: theme.textSecondary }}>
              Total Spent
            </ThemedText>
            <ThemedText type="h3" style={{ color: theme.primary }}>
              {formatCurrency(totalFiltered)}
            </ThemedText>
          </View>
        </View>
        {expensesWithLocation.length > 0 && Platform.OS !== "web" ? (
          <Pressable
            onPress={handleOpenMap}
            style={[styles.mapButton, { backgroundColor: theme.primary + "15" }]}
          >
            <Feather name="map-pin" size={16} color={theme.primary} />
            <ThemedText type="small" style={{ color: theme.primary, marginLeft: 6 }}>
              View {expensesWithLocation.length} on Map
            </ThemedText>
            <Feather name="chevron-right" size={16} color={theme.primary} />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.searchRow}>
        <View style={[styles.searchContainer, { backgroundColor: theme.backgroundSecondary }]}>
          <Feather name="search" size={18} color={theme.textSecondary} />
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            placeholder="Search expenses..."
            placeholderTextColor={theme.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery !== "" ? (
            <Pressable onPress={() => setSearchQuery("")} hitSlop={8}>
              <Feather name="x" size={18} color={theme.textSecondary} />
            </Pressable>
          ) : null}
        </View>

        <Pressable 
          onPress={toggleFilters}
          style={[
            styles.filterButton, 
            { 
              backgroundColor: hasActiveFilters ? theme.primary + "20" : theme.backgroundSecondary,
              borderColor: hasActiveFilters ? theme.primary : "transparent",
            }
          ]}
        >
          <Feather 
            name="filter" 
            size={18} 
            color={hasActiveFilters ? theme.primary : theme.textSecondary} 
          />
        </Pressable>
      </View>

      {showFilters ? (
        <Animated.View 
          entering={FadeIn.duration(200)}
          style={styles.filtersContainer}
        >
          <View style={styles.filterHeader}>
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              Filter by category
            </ThemedText>
            {hasActiveFilters ? (
              <Pressable onPress={clearFilters}>
                <ThemedText type="small" style={{ color: theme.primary }}>
                  Clear all
                </ThemedText>
              </Pressable>
            ) : null}
          </View>
          <View style={styles.categoryFilters}>
            {categories.map((category) => (
              <CategoryChip
                key={category.id}
                category={category.name}
                selected={selectedCategory === category.name}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setSelectedCategory(
                    selectedCategory === category.name ? null : category.name
                  );
                }}
              />
            ))}
          </View>
        </Animated.View>
      ) : null}

      {hasActiveFilters ? (
        <View style={styles.resultsInfo}>
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            {filteredExpenses.length} expense{filteredExpenses.length !== 1 ? "s" : ""} found
          </ThemedText>
          <ThemedText type="small" style={{ color: theme.primary }}>
            Total: {formatCurrency(totalFiltered)}
          </ThemedText>
        </View>
      ) : null}
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
      {expenses.length > 0 ? (
        <SectionList
          sections={groupedExpenses}
          keyExtractor={(item) => item.id}
          renderItem={renderExpense}
          renderSectionHeader={renderSectionHeader}
          ListHeaderComponent={ListHeader}
          contentContainerStyle={{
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
          stickySectionHeadersEnabled={true}
          ListEmptyComponent={
            hasActiveFilters ? (
              <View style={styles.noResults}>
                <Feather name="search" size={40} color={theme.textSecondary} />
                <ThemedText type="body" style={{ color: theme.textSecondary, marginTop: Spacing.md }}>
                  No expenses match your filters
                </ThemedText>
              </View>
            ) : null
          }
        />
      ) : (
        <View style={styles.emptyState}>
          <View style={[styles.emptyIcon, { backgroundColor: theme.backgroundSecondary }]}>
            <Feather name="credit-card" size={40} color={theme.textSecondary} />
          </View>
          <ThemedText type="h4" style={[styles.emptyText, { color: theme.text }]}>
            No expenses yet
          </ThemedText>
          <ThemedText type="body" style={[styles.emptySubtext, { color: theme.textSecondary }]}>
            Start tracking your spending by{"\n"}adding your first expense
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
  listHeader: {
    paddingTop: Spacing.md,
    marginBottom: Spacing.sm,
  },
  summaryCard: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  mapButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: Spacing.md,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.full,
  },
  summaryItem: {
    flex: 1,
    alignItems: "center",
  },
  summaryDivider: {
    width: 1,
    height: 40,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.lg,
    gap: Spacing.sm,
    flex: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 4,
  },
  filterButton: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.lg,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  filtersContainer: {
    marginTop: Spacing.md,
  },
  filterHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  categoryFilters: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  resultsInfo: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.05)",
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: Spacing.sm,
  },
  sectionTitle: {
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
    borderRadius: BorderRadius.lg,
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing["2xl"],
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
    textAlign: "center",
  },
  emptySubtext: {
    textAlign: "center",
    lineHeight: 22,
  },
  noResults: {
    alignItems: "center",
    paddingVertical: Spacing["3xl"],
  },
});
