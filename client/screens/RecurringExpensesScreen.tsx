import React, { useState } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  Alert,
  Pressable,
  TextInput,
  Switch,
  Modal,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeIn, FadeInDown, FadeOut, Layout } from "react-native-reanimated";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { GlassCard } from "@/components/GlassCard";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { useTheme } from "@/hooks/useTheme";
import { useData, RecurringExpense } from "@/context/DataContext";
import { Spacing, BorderRadius } from "@/constants/theme";
import { CategoryChip } from "@/components/CategoryChip";

type Frequency = "daily" | "weekly" | "monthly" | "yearly";

const frequencyLabels: Record<Frequency, string> = {
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
  yearly: "Yearly",
};

function RecurringExpenseCard({
  expense,
  currency,
  onToggle,
  onEdit,
  onDelete,
}: {
  expense: RecurringExpense;
  currency: string;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { theme } = useTheme();

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
    }).format(value);
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <Animated.View
      entering={FadeInDown.duration(300)}
      exiting={FadeOut.duration(200)}
      layout={Layout.springify()}
    >
      <GlassCard style={StyleSheet.flatten([styles.expenseCard, !expense.is_active ? styles.inactiveCard : null])}>
        <View style={styles.cardHeader}>
          <View style={styles.cardHeaderLeft}>
            <ThemedText type="h4" style={{ color: theme.text }}>
              {formatCurrency(expense.amount)}
            </ThemedText>
            <View style={[styles.frequencyBadge, { backgroundColor: theme.primary + "20" }]}>
              <ThemedText type="small" style={{ color: theme.primary }}>
                {frequencyLabels[expense.frequency]}
              </ThemedText>
            </View>
          </View>
          <Switch
            value={expense.is_active}
            onValueChange={onToggle}
            trackColor={{ false: theme.border, true: theme.primary + "60" }}
            thumbColor={expense.is_active ? theme.primary : theme.backgroundSecondary}
          />
        </View>

        <View style={styles.cardBody}>
          <View style={styles.categoryRow}>
            <Feather name="tag" size={14} color={theme.textSecondary} />
            <ThemedText type="body" style={{ color: theme.text, marginLeft: Spacing.xs }}>
              {expense.category}
            </ThemedText>
          </View>
          {expense.note ? (
            <ThemedText type="caption" style={{ color: theme.textSecondary, marginTop: Spacing.xs }}>
              {expense.note}
            </ThemedText>
          ) : null}
          <View style={styles.nextDateRow}>
            <Feather name="calendar" size={14} color={theme.textSecondary} />
            <ThemedText type="caption" style={{ color: theme.textSecondary, marginLeft: Spacing.xs }}>
              Next: {formatDate(expense.next_date)}
            </ThemedText>
          </View>
        </View>

        <View style={[styles.cardActions, { borderTopColor: theme.border }]}>
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onEdit();
            }}
            style={({ pressed }) => [styles.actionButton, { opacity: pressed ? 0.7 : 1 }]}
          >
            <Feather name="edit-2" size={16} color={theme.primary} />
            <ThemedText type="small" style={{ color: theme.primary, marginLeft: Spacing.xs }}>
              Edit
            </ThemedText>
          </Pressable>
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onDelete();
            }}
            style={({ pressed }) => [styles.actionButton, { opacity: pressed ? 0.7 : 1 }]}
          >
            <Feather name="trash-2" size={16} color={theme.danger} />
            <ThemedText type="small" style={{ color: theme.danger, marginLeft: Spacing.xs }}>
              Delete
            </ThemedText>
          </Pressable>
        </View>
      </GlassCard>
    </Animated.View>
  );
}

export default function RecurringExpensesScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const {
    recurringExpenses,
    categories,
    settings,
    addRecurringExpense,
    updateRecurringExpense,
    deleteRecurringExpense,
  } = useData();

  const [showModal, setShowModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState<RecurringExpense | null>(null);
  const [amount, setAmount] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [note, setNote] = useState("");
  const [frequency, setFrequency] = useState<Frequency>("monthly");
  const [nextDate, setNextDate] = useState(new Date().toISOString().split("T")[0]);
  const [saving, setSaving] = useState(false);

  const formatDateForDisplay = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const getPresetDates = () => {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    
    const nextWeek = new Date(today);
    nextWeek.setDate(today.getDate() + 7);
    
    const nextMonth = new Date(today);
    nextMonth.setMonth(today.getMonth() + 1);
    nextMonth.setDate(1);
    
    const firstOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 1);
    
    return [
      { label: "Today", date: today.toISOString().split("T")[0] },
      { label: "Tomorrow", date: tomorrow.toISOString().split("T")[0] },
      { label: "In 1 Week", date: nextWeek.toISOString().split("T")[0] },
      { label: `1st of Next Month`, date: firstOfMonth.toISOString().split("T")[0] },
      { label: "Next Month", date: nextMonth.toISOString().split("T")[0] },
    ];
  };

  const handleDateSelect = () => {
    const presets = getPresetDates();
    
    Alert.alert(
      "Select Start Date",
      "When should this recurring expense first occur?",
      [
        ...presets.map((preset) => ({
          text: `${preset.label} (${formatDateForDisplay(preset.date)})`,
          onPress: () => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setNextDate(preset.date);
          },
        })),
        { text: "Cancel", style: "cancel" },
      ]
    );
  };

  const resetForm = () => {
    setAmount("");
    setSelectedCategory("");
    setNote("");
    setFrequency("monthly");
    setNextDate(new Date().toISOString().split("T")[0]);
    setEditingExpense(null);
  };

  const openAddModal = () => {
    resetForm();
    setShowModal(true);
  };

  const openEditModal = (expense: RecurringExpense) => {
    setEditingExpense(expense);
    setAmount(expense.amount.toString());
    setSelectedCategory(expense.category);
    setNote(expense.note || "");
    setFrequency(expense.frequency);
    setNextDate(expense.next_date);
    setShowModal(true);
  };

  const handleSave = async () => {
    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      Alert.alert("Invalid Amount", "Please enter a valid amount greater than 0.");
      return;
    }
    if (!selectedCategory) {
      Alert.alert("Select Category", "Please select a category for this expense.");
      return;
    }

    setSaving(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      if (editingExpense) {
        const { error } = await updateRecurringExpense(editingExpense.id, {
          amount: parsedAmount,
          category: selectedCategory,
          note: note.trim() || undefined,
          frequency,
          next_date: nextDate,
        });
        if (error) throw error;
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        const { error } = await addRecurringExpense({
          amount: parsedAmount,
          category: selectedCategory,
          note: note.trim() || undefined,
          frequency,
          next_date: nextDate,
          is_active: true,
        });
        if (error) throw error;
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      setShowModal(false);
      resetForm();
    } catch (err: any) {
      Alert.alert("Error", err.message || "Failed to save recurring expense");
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (expense: RecurringExpense) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await updateRecurringExpense(expense.id, { is_active: !expense.is_active });
  };

  const handleDelete = (expense: RecurringExpense) => {
    Alert.alert(
      "Delete Recurring Expense",
      `Are you sure you want to delete this ${frequencyLabels[expense.frequency].toLowerCase()} expense?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            await deleteRecurringExpense(expense.id);
          },
        },
      ]
    );
  };

  const activeCount = recurringExpenses.filter((e) => e.is_active).length;
  const monthlyTotal = recurringExpenses
    .filter((e) => e.is_active)
    .reduce((sum, e) => {
      switch (e.frequency) {
        case "daily":
          return sum + e.amount * 30;
        case "weekly":
          return sum + e.amount * 4;
        case "monthly":
          return sum + e.amount;
        case "yearly":
          return sum + e.amount / 12;
        default:
          return sum;
      }
    }, 0);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: settings.currency,
      minimumFractionDigits: 0,
    }).format(value);
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={{
          paddingTop: Spacing.lg,
          paddingBottom: insets.bottom + Spacing.xl + 80,
          paddingHorizontal: Spacing.lg,
        }}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeInDown.duration(400).delay(0)}>
          <GlassCard gradient style={styles.summaryCard}>
            <View style={styles.summaryRow}>
              <View style={styles.summaryItem}>
                <ThemedText type="h2" style={{ color: theme.primary }}>
                  {activeCount}
                </ThemedText>
                <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                  Active
                </ThemedText>
              </View>
              <View style={[styles.summaryDivider, { backgroundColor: theme.border }]} />
              <View style={styles.summaryItem}>
                <ThemedText type="h4" style={{ color: theme.primary }}>
                  {formatCurrency(monthlyTotal)}
                </ThemedText>
                <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                  Monthly Est.
                </ThemedText>
              </View>
            </View>
          </GlassCard>
        </Animated.View>

        {recurringExpenses.length === 0 ? (
          <Animated.View entering={FadeIn.duration(400).delay(200)} style={styles.emptyState}>
            <View style={[styles.emptyIcon, { backgroundColor: theme.primary + "15" }]}>
              <Feather name="repeat" size={32} color={theme.primary} />
            </View>
            <ThemedText type="h4" style={{ color: theme.text, marginTop: Spacing.lg }}>
              No Recurring Expenses
            </ThemedText>
            <ThemedText
              type="body"
              style={{ color: theme.textSecondary, textAlign: "center", marginTop: Spacing.sm }}
            >
              Add expenses that repeat automatically like rent, subscriptions, or bills.
            </ThemedText>
          </Animated.View>
        ) : (
          <View style={styles.expenseList}>
            {recurringExpenses.map((expense, index) => (
              <RecurringExpenseCard
                key={expense.id}
                expense={expense}
                currency={settings.currency}
                onToggle={() => handleToggle(expense)}
                onEdit={() => openEditModal(expense)}
                onDelete={() => handleDelete(expense)}
              />
            ))}
          </View>
        )}
      </ScrollView>

      <View style={[styles.fabContainer, { bottom: insets.bottom + Spacing.lg }]}>
        <Pressable
          onPress={openAddModal}
          style={({ pressed }) => [
            styles.fab,
            { backgroundColor: theme.primary, opacity: pressed ? 0.9 : 1 },
          ]}
        >
          <Feather name="plus" size={24} color="#FFFFFF" />
        </Pressable>
      </View>

      <Modal
        visible={showModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowModal(false)}
      >
        <View style={[styles.modalContainer, { backgroundColor: theme.backgroundRoot }]}>
          <View style={[styles.modalHeader, { borderBottomColor: theme.border }]}>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setShowModal(false);
                resetForm();
              }}
            >
              <ThemedText type="body" style={{ color: theme.primary }}>
                Cancel
              </ThemedText>
            </Pressable>
            <ThemedText type="h4" style={{ color: theme.text }}>
              {editingExpense ? "Edit" : "New"} Recurring Expense
            </ThemedText>
            <Pressable
              onPress={handleSave}
              disabled={saving}
              style={{ opacity: saving ? 0.5 : 1 }}
            >
              <ThemedText type="body" style={{ color: theme.primary, fontWeight: "600" }}>
                {saving ? "Saving..." : "Save"}
              </ThemedText>
            </Pressable>
          </View>

          <KeyboardAwareScrollViewCompat
            style={styles.modalContent}
            contentContainerStyle={{ padding: Spacing.lg }}
          >
            <View style={styles.formGroup}>
              <ThemedText type="small" style={[styles.label, { color: theme.textSecondary }]}>
                Amount
              </ThemedText>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.cardBackground,
                    color: theme.text,
                    borderColor: theme.inputBorder,
                  },
                ]}
                value={amount}
                onChangeText={setAmount}
                keyboardType="decimal-pad"
                placeholder="0.00"
                placeholderTextColor={theme.textSecondary}
              />
            </View>

            <View style={styles.formGroup}>
              <ThemedText type="small" style={[styles.label, { color: theme.textSecondary }]}>
                Category
              </ThemedText>
              <View style={styles.categoryList}>
                {categories.map((cat) => (
                  <CategoryChip
                    key={cat.id}
                    category={cat.name}
                    selected={selectedCategory === cat.name}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setSelectedCategory(cat.name);
                    }}
                  />
                ))}
              </View>
            </View>

            <View style={styles.formGroup}>
              <ThemedText type="small" style={[styles.label, { color: theme.textSecondary }]}>
                Frequency
              </ThemedText>
              <View style={styles.frequencyRow}>
                {(["daily", "weekly", "monthly", "yearly"] as Frequency[]).map((freq) => (
                  <Pressable
                    key={freq}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setFrequency(freq);
                    }}
                    style={[
                      styles.frequencyButton,
                      {
                        backgroundColor:
                          frequency === freq ? theme.primary : theme.cardBackground,
                        borderColor: frequency === freq ? theme.primary : theme.inputBorder,
                      },
                    ]}
                  >
                    <ThemedText
                      type="small"
                      style={{
                        color: frequency === freq ? "#FFFFFF" : theme.text,
                        fontWeight: frequency === freq ? "600" : "400",
                      }}
                    >
                      {frequencyLabels[freq]}
                    </ThemedText>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.formGroup}>
              <ThemedText type="small" style={[styles.label, { color: theme.textSecondary }]}>
                First Occurrence
              </ThemedText>
              <Pressable
                onPress={handleDateSelect}
                style={[
                  styles.datePickerButton,
                  {
                    backgroundColor: theme.cardBackground,
                    borderColor: theme.inputBorder,
                  },
                ]}
              >
                <Feather name="calendar" size={18} color={theme.primary} />
                <ThemedText type="body" style={{ color: theme.text, marginLeft: Spacing.sm }}>
                  {formatDateForDisplay(nextDate)}
                </ThemedText>
              </Pressable>
            </View>

            <View style={styles.formGroup}>
              <ThemedText type="small" style={[styles.label, { color: theme.textSecondary }]}>
                Note (Optional)
              </ThemedText>
              <TextInput
                style={[
                  styles.input,
                  styles.textArea,
                  {
                    backgroundColor: theme.cardBackground,
                    color: theme.text,
                    borderColor: theme.inputBorder,
                  },
                ]}
                value={note}
                onChangeText={setNote}
                placeholder="e.g., Netflix subscription"
                placeholderTextColor={theme.textSecondary}
                multiline
                numberOfLines={3}
              />
            </View>
          </KeyboardAwareScrollViewCompat>
        </View>
      </Modal>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  summaryCard: {
    marginBottom: Spacing.lg,
    padding: Spacing.lg,
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  summaryItem: {
    alignItems: "center",
    paddingHorizontal: Spacing.xl,
  },
  summaryDivider: {
    width: 1,
    height: 40,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.xl * 2,
    paddingHorizontal: Spacing.xl,
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: "center",
    alignItems: "center",
  },
  expenseList: {
    gap: Spacing.md,
  },
  expenseCard: {
    padding: Spacing.md,
  },
  inactiveCard: {
    opacity: 0.6,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  cardHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  frequencyBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.sm,
  },
  cardBody: {
    marginBottom: Spacing.sm,
  },
  categoryRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  nextDateRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: Spacing.sm,
  },
  cardActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: Spacing.lg,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.xs,
  },
  fabContainer: {
    position: "absolute",
    right: Spacing.lg,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: Spacing.lg,
    borderBottomWidth: 1,
  },
  modalContent: {
    flex: 1,
  },
  formGroup: {
    marginBottom: Spacing.lg,
  },
  label: {
    marginBottom: Spacing.sm,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  input: {
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    fontSize: 16,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: "top",
  },
  categoryList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  frequencyRow: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  frequencyButton: {
    flex: 1,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.xs,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    alignItems: "center",
  },
  datePickerButton: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
  },
});
