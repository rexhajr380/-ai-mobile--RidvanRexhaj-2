import React, { useState, useEffect, useCallback } from "react";
import { View, StyleSheet, Alert, Pressable, ActivityIndicator, Platform } from "react-native";
import { useNavigation, useRoute, RouteProp, useFocusEffect } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown } from "react-native-reanimated";
import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { CategoryChip } from "@/components/CategoryChip";
import { GlassCard } from "@/components/GlassCard";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { useTheme } from "@/hooks/useTheme";
import { useData } from "@/context/DataContext";
import { Spacing, BorderRadius } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList, "AddExpense">;
type RouteProps = RouteProp<RootStackParamList, "AddExpense">;

const quickAmounts = [10, 25, 50, 100, 200];

export default function AddExpenseScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteProps>();
  const insets = useSafeAreaInsets();
  const { 
    categories, 
    expenses, 
    addExpense, 
    updateExpense, 
    deleteExpense, 
    fetchCategories,
    loading: dataLoading,
    settings,
  } = useData();

  const expenseId = route.params?.expenseId;
  const isEditing = !!expenseId;
  const existingExpense = expenses.find((e) => e.id === expenseId);

  const [amount, setAmount] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [saving, setSaving] = useState(false);
  const [categoriesLoading, setCategoriesLoading] = useState(false);
  const [errors, setErrors] = useState<{ amount?: string; category?: string }>({});

  useFocusEffect(
    useCallback(() => {
      if (categories.length === 0) {
        setCategoriesLoading(true);
        fetchCategories().finally(() => setCategoriesLoading(false));
      }
    }, [categories.length, fetchCategories])
  );

  useEffect(() => {
    if (existingExpense) {
      setAmount(existingExpense.amount.toString());
      setSelectedCategory(existingExpense.category);
      setNote(existingExpense.note || "");
      setDate(existingExpense.date);
    }
  }, [existingExpense]);

  useEffect(() => {
    navigation.setOptions({
      headerTitle: isEditing ? "Edit Expense" : "Add Expense",
      headerLeft: () => (
        <Pressable 
          onPress={() => navigation.goBack()} 
          style={styles.headerButton}
          hitSlop={8}
        >
          <ThemedText type="body" style={{ color: theme.primary }}>
            Cancel
          </ThemedText>
        </Pressable>
      ),
      headerRight: () =>
        isEditing ? (
          <Pressable 
            onPress={handleDelete} 
            style={styles.headerButton}
            hitSlop={8}
          >
            <Feather name="trash-2" size={20} color={theme.danger} />
          </Pressable>
        ) : null,
    });
  }, [navigation, isEditing, theme]);

  const validate = () => {
    const newErrors: { amount?: string; category?: string } = {};
    
    const parsedAmount = parseFloat(amount);
    if (!amount.trim()) {
      newErrors.amount = "Amount is required";
    } else if (isNaN(parsedAmount) || parsedAmount <= 0) {
      newErrors.amount = "Enter a valid positive amount";
    } else if (parsedAmount > 999999) {
      newErrors.amount = "Amount is too large";
    }
    
    if (!selectedCategory) {
      newErrors.category = "Please select a category";
    }

    const selectedDate = new Date(date);
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    if (selectedDate > today) {
      newErrors.amount = "Cannot add future expenses";
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    setSaving(true);

    try {
      const expenseData = {
        amount: parseFloat(parseFloat(amount).toFixed(2)),
        category: selectedCategory,
        note: note.trim() || undefined,
        date,
      };

      const { error } = isEditing
        ? await updateExpense(expenseId, expenseData)
        : await addExpense(expenseData);

      if (error) {
        Alert.alert("Error", error.message || "Failed to save expense. Please try again.");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        navigation.goBack();
      }
    } catch (err: any) {
      Alert.alert("Error", "An unexpected error occurred. Please try again.");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    if (!expenseId) return;

    Alert.alert(
      "Delete Expense",
      "Are you sure you want to delete this expense? This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              await deleteExpense(expenseId);
              navigation.goBack();
            } catch (err) {
              Alert.alert("Error", "Failed to delete expense. Please try again.");
            }
          },
        },
      ]
    );
  };

  const handleQuickAmount = (quickAmount: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const current = parseFloat(amount) || 0;
    setAmount((current + quickAmount).toString());
    setErrors((prev) => ({ ...prev, amount: undefined }));
  };

  const handleCategorySelect = (categoryName: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedCategory(categoryName);
    setErrors((prev) => ({ ...prev, category: undefined }));
  };

  const handleDateChange = () => {
    if (Platform.OS === "ios") {
      Alert.prompt(
        "Enter Date",
        "Format: YYYY-MM-DD",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Set",
            onPress: (newDate: string | undefined) => {
              if (newDate && /^\d{4}-\d{2}-\d{2}$/.test(newDate)) {
                const parsedDate = new Date(newDate);
                if (!isNaN(parsedDate.getTime())) {
                  setDate(newDate);
                } else {
                  Alert.alert("Invalid Date", "Please enter a valid date.");
                }
              } else if (newDate) {
                Alert.alert("Invalid Format", "Please use YYYY-MM-DD format.");
              }
            },
          },
        ],
        "plain-text",
        date
      );
    } else {
      Alert.alert(
        "Change Date",
        "Date picker is available on iOS. Current date: " + formatDateForDisplay(date),
        [
          { text: "Today", onPress: () => setDate(new Date().toISOString().split("T")[0]) },
          { text: "Yesterday", onPress: () => {
            const yesterday = new Date();
            yesterday.setDate(yesterday.getDate() - 1);
            setDate(yesterday.toISOString().split("T")[0]);
          }},
          { text: "Cancel", style: "cancel" },
        ]
      );
    }
  };

  const formatDateForDisplay = (dateStr: string) => {
    const d = new Date(dateStr);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    if (d.toDateString() === today.toDateString()) {
      return "Today";
    } else if (d.toDateString() === yesterday.toDateString()) {
      return "Yesterday";
    }
    
    return d.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  };

  const getCurrencySymbol = () => {
    const symbols: Record<string, string> = {
      USD: "$",
      EUR: "\u20AC",
      GBP: "\u00A3",
      JPY: "\u00A5",
      CAD: "C$",
      AUD: "A$",
    };
    return symbols[settings.currency] || "$";
  };

  const canSave = amount.trim() !== "" && selectedCategory !== "" && !saving && !categoriesLoading;

  return (
    <KeyboardAwareScrollViewCompat
      style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
      contentContainerStyle={{
        paddingTop: Spacing.lg,
        paddingBottom: insets.bottom + Spacing.xl,
        paddingHorizontal: Spacing.lg,
      }}
    >
      <Animated.View entering={FadeInDown.duration(300).delay(0)}>
        <GlassCard style={styles.amountCard}>
          <ThemedText type="caption" style={{ color: theme.textSecondary, marginBottom: Spacing.sm }}>
            Amount
          </ThemedText>
          <View style={styles.amountContainer}>
            <ThemedText type="h2" style={[styles.currencySymbol, { color: theme.primary }]}>
              {getCurrencySymbol()}
            </ThemedText>
            <Input
              placeholder="0.00"
              value={amount}
              onChangeText={(text) => {
                const cleaned = text.replace(/[^0-9.]/g, "");
                const parts = cleaned.split(".");
                if (parts.length > 2) return;
                if (parts[1] && parts[1].length > 2) return;
                setAmount(cleaned);
                setErrors((prev) => ({ ...prev, amount: undefined }));
              }}
              error={errors.amount}
              keyboardType="decimal-pad"
              containerStyle={styles.amountInputContainer}
              style={styles.amountField}
            />
          </View>
          
          <View style={styles.quickAmounts}>
            {quickAmounts.map((quickAmount) => (
              <Pressable
                key={quickAmount}
                onPress={() => handleQuickAmount(quickAmount)}
                style={[
                  styles.quickAmountButton,
                  { backgroundColor: theme.primary + "15", borderColor: theme.primary + "30" },
                ]}
              >
                <ThemedText type="small" style={{ color: theme.primary, fontWeight: "600" }}>
                  +{getCurrencySymbol()}{quickAmount}
                </ThemedText>
              </Pressable>
            ))}
          </View>
        </GlassCard>
      </Animated.View>

      <Animated.View entering={FadeInDown.duration(300).delay(100)}>
        <View style={styles.section}>
          <ThemedText type="small" style={[styles.label, { color: theme.textSecondary }]}>
            Category
          </ThemedText>
          
          {categoriesLoading || (categories.length === 0 && dataLoading) ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color={theme.primary} />
              <ThemedText type="small" style={{ color: theme.textSecondary, marginLeft: Spacing.sm }}>
                Loading categories...
              </ThemedText>
            </View>
          ) : categories.length === 0 ? (
            <View style={styles.noCategoriesContainer}>
              <Feather name="folder" size={24} color={theme.textSecondary} />
              <ThemedText type="small" style={{ color: theme.textSecondary, marginTop: Spacing.sm }}>
                No categories available
              </ThemedText>
              <Pressable 
                onPress={() => {
                  setCategoriesLoading(true);
                  fetchCategories().finally(() => setCategoriesLoading(false));
                }}
                style={[styles.retryButton, { backgroundColor: theme.primary }]}
              >
                <ThemedText type="small" style={{ color: "#FFFFFF" }}>
                  Retry
                </ThemedText>
              </Pressable>
            </View>
          ) : (
            <View style={styles.categoryGrid}>
              {categories.map((category, index) => (
                <Animated.View 
                  key={category.id}
                  entering={FadeInDown.duration(200).delay(index * 30)}
                >
                  <CategoryChip
                    category={category.name}
                    selected={selectedCategory === category.name}
                    onPress={() => handleCategorySelect(category.name)}
                  />
                </Animated.View>
              ))}
            </View>
          )}
          
          {errors.category ? (
            <ThemedText type="small" style={[styles.errorText, { color: theme.danger }]}>
              {errors.category}
            </ThemedText>
          ) : null}
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.duration(300).delay(200)}>
        <View style={styles.section}>
          <ThemedText type="small" style={[styles.label, { color: theme.textSecondary }]}>
            Date
          </ThemedText>
          <Pressable
            style={[
              styles.dateButton,
              {
                backgroundColor: theme.cardBackground,
                borderColor: theme.inputBorder,
              },
            ]}
            onPress={handleDateChange}
          >
            <Feather name="calendar" size={20} color={theme.primary} />
            <ThemedText type="body" style={styles.dateText}>
              {formatDateForDisplay(date)}
            </ThemedText>
            <Feather name="chevron-right" size={18} color={theme.textSecondary} />
          </Pressable>
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.duration(300).delay(300)}>
        <Input
          label="Note (optional)"
          placeholder="What was this expense for?"
          value={note}
          onChangeText={setNote}
          multiline
          numberOfLines={3}
          containerStyle={styles.section}
          style={styles.noteInput}
        />
      </Animated.View>

      <Animated.View entering={FadeInDown.duration(300).delay(400)}>
        <Button 
          onPress={handleSave} 
          disabled={!canSave} 
          style={[
            styles.saveButton,
            !canSave && { opacity: 0.5 }
          ]}
        >
          {saving ? (
            <View style={styles.savingContainer}>
              <ActivityIndicator size="small" color="#FFFFFF" />
              <ThemedText type="body" style={{ color: "#FFFFFF", marginLeft: Spacing.sm }}>
                Saving...
              </ThemedText>
            </View>
          ) : (
            isEditing ? "Update Expense" : "Add Expense"
          )}
        </Button>
      </Animated.View>
    </KeyboardAwareScrollViewCompat>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerButton: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  amountCard: {
    marginBottom: Spacing.lg,
  },
  amountContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  currencySymbol: {
    marginRight: Spacing.xs,
  },
  amountInputContainer: {
    flex: 1,
    marginBottom: 0,
  },
  amountField: {
    fontSize: 36,
    fontWeight: "700",
    height: 56,
    borderWidth: 0,
    backgroundColor: "transparent",
    paddingHorizontal: 0,
  },
  quickAmounts: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  quickAmountButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  section: {
    marginBottom: Spacing.lg,
  },
  label: {
    marginBottom: Spacing.sm,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  categoryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  loadingContainer: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    justifyContent: "center",
  },
  noCategoriesContainer: {
    alignItems: "center",
    padding: Spacing.xl,
  },
  retryButton: {
    marginTop: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
  },
  errorText: {
    marginTop: Spacing.xs,
  },
  dateButton: {
    flexDirection: "row",
    alignItems: "center",
    height: Spacing.inputHeight,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
  },
  dateText: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  noteInput: {
    height: 100,
    textAlignVertical: "top",
    paddingTop: Spacing.md,
  },
  saveButton: {
    marginTop: Spacing.lg,
  },
  savingContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
});
