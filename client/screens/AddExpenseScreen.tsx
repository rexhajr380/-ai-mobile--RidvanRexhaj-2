import React, { useState, useEffect } from "react";
import { View, StyleSheet, Alert, ScrollView, Pressable } from "react-native";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { CategoryChip } from "@/components/CategoryChip";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { useTheme } from "@/hooks/useTheme";
import { useData } from "@/context/DataContext";
import { Spacing, BorderRadius } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList, "AddExpense">;
type RouteProps = RouteProp<RootStackParamList, "AddExpense">;

export default function AddExpenseScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteProps>();
  const insets = useSafeAreaInsets();
  const { categories, expenses, addExpense, updateExpense, deleteExpense } = useData();

  const expenseId = route.params?.expenseId;
  const isEditing = !!expenseId;
  const existingExpense = expenses.find((e) => e.id === expenseId);

  const [amount, setAmount] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ amount?: string; category?: string }>({});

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
        <Pressable onPress={() => navigation.goBack()} style={styles.headerButton}>
          <ThemedText type="body" style={{ color: theme.primary }}>
            Cancel
          </ThemedText>
        </Pressable>
      ),
      headerRight: () =>
        isEditing ? (
          <Pressable onPress={handleDelete} style={styles.headerButton}>
            <Feather name="trash-2" size={20} color={theme.danger} />
          </Pressable>
        ) : null,
    });
  }, [navigation, isEditing, theme]);

  const validate = () => {
    const newErrors: { amount?: string; category?: string } = {};
    
    if (!amount.trim()) {
      newErrors.amount = "Amount is required";
    } else if (isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      newErrors.amount = "Enter a valid amount";
    }
    
    if (!selectedCategory) {
      newErrors.category = "Please select a category";
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    setLoading(true);

    try {
      const expenseData = {
        amount: parseFloat(amount),
        category: selectedCategory,
        note: note.trim() || undefined,
        date,
      };

      const { error } = isEditing
        ? await updateExpense(expenseId, expenseData)
        : await addExpense(expenseData);

      if (error) {
        Alert.alert("Error", error.message);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        navigation.goBack();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = () => {
    if (!expenseId) return;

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
            navigation.goBack();
          },
        },
      ]
    );
  };

  const formatDateForDisplay = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <KeyboardAwareScrollViewCompat
      style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
      contentContainerStyle={{
        paddingTop: Spacing.lg,
        paddingBottom: insets.bottom + Spacing.xl,
        paddingHorizontal: Spacing.lg,
      }}
    >
      <View style={styles.amountContainer}>
        <ThemedText type="h3" style={styles.currencySymbol}>
          $
        </ThemedText>
        <Input
          placeholder="0.00"
          value={amount}
          onChangeText={setAmount}
          error={errors.amount}
          keyboardType="decimal-pad"
          containerStyle={styles.amountInput}
          style={styles.amountField}
        />
      </View>

      <View style={styles.section}>
        <ThemedText type="small" style={[styles.label, { color: theme.textSecondary }]}>
          Category
        </ThemedText>
        <View style={styles.categoryGrid}>
          {categories.map((category) => (
            <CategoryChip
              key={category.id}
              category={category.name}
              selected={selectedCategory === category.name}
              onPress={() => setSelectedCategory(category.name)}
            />
          ))}
        </View>
        {errors.category ? (
          <ThemedText type="small" style={[styles.errorText, { color: theme.danger }]}>
            {errors.category}
          </ThemedText>
        ) : null}
      </View>

      <View style={styles.section}>
        <ThemedText type="small" style={[styles.label, { color: theme.textSecondary }]}>
          Date
        </ThemedText>
        <Pressable
          style={[
            styles.dateButton,
            {
              backgroundColor: theme.backgroundDefault,
              borderColor: theme.inputBorder,
            },
          ]}
          onPress={() => {
            Alert.prompt(
              "Enter Date",
              "Format: YYYY-MM-DD",
              [
                { text: "Cancel", style: "cancel" },
                {
                  text: "Set",
                  onPress: (newDate: string | undefined) => {
                    if (newDate && /^\d{4}-\d{2}-\d{2}$/.test(newDate)) {
                      setDate(newDate);
                    }
                  },
                },
              ],
              "plain-text",
              date
            );
          }}
        >
          <Feather name="calendar" size={20} color={theme.textSecondary} />
          <ThemedText type="body" style={styles.dateText}>
            {formatDateForDisplay(date)}
          </ThemedText>
        </Pressable>
      </View>

      <Input
        label="Note (optional)"
        placeholder="Add a note about this expense"
        value={note}
        onChangeText={setNote}
        multiline
        numberOfLines={3}
        containerStyle={styles.section}
        style={styles.noteInput}
      />

      <Button onPress={handleSave} disabled={loading} style={styles.saveButton}>
        {loading ? "Saving..." : isEditing ? "Update Expense" : "Add Expense"}
      </Button>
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
  amountContainer: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: Spacing.lg,
  },
  currencySymbol: {
    marginTop: Spacing.lg + 8,
    marginRight: Spacing.sm,
  },
  amountInput: {
    flex: 1,
    marginBottom: 0,
  },
  amountField: {
    fontSize: 32,
    fontWeight: "700",
    height: 64,
  },
  section: {
    marginBottom: Spacing.lg,
  },
  label: {
    marginBottom: Spacing.sm,
    fontWeight: "500",
  },
  categoryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  errorText: {
    marginTop: Spacing.xs,
  },
  dateButton: {
    flexDirection: "row",
    alignItems: "center",
    height: Spacing.inputHeight,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
  },
  dateText: {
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
});
