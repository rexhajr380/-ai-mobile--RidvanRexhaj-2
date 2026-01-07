import React, { useState, useEffect } from "react";
import { View, StyleSheet, Alert, Pressable, Platform, ActivityIndicator, Linking } from "react-native";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as Location from "expo-location";
import Animated, { FadeInDown } from "react-native-reanimated";
import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { useTheme } from "@/hooks/useTheme";
import { useData } from "@/context/DataContext";
import { Spacing, BorderRadius, CategoryColors, CategoryIcons } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList, "AddExpense">;
type RouteProps = RouteProp<RootStackParamList, "AddExpense">;

const QUICK_AMOUNTS = [5, 10, 25, 50, 100];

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
    settings,
  } = useData();

  const expenseId = route.params?.expenseId;
  const isEditing = !!expenseId;
  const existingExpense = expenses.find((e) => e.id === expenseId);

  const [amount, setAmount] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("food");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [saving, setSaving] = useState(false);
  const [location, setLocation] = useState<{ latitude: number; longitude: number; name?: string } | null>(null);
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [locationPermission, requestLocationPermission] = Location.useForegroundPermissions();

  useEffect(() => {
    if (existingExpense) {
      setAmount(existingExpense.amount.toString());
      setSelectedCategory(existingExpense.category);
      setNote(existingExpense.note || "");
      setDate(existingExpense.date);
      if (existingExpense.latitude && existingExpense.longitude) {
        setLocation({
          latitude: existingExpense.latitude,
          longitude: existingExpense.longitude,
          name: existingExpense.location_name,
        });
      }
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

  const getCurrencySymbol = () => {
    const symbols: Record<string, string> = {
      USD: "$", EUR: "\u20AC", GBP: "\u00A3", JPY: "\u00A5", CAD: "C$", AUD: "A$",
    };
    return symbols[settings.currency] || "$";
  };

  const handleSave = async () => {
    const parsedAmount = parseFloat(amount);
    
    if (!amount.trim() || isNaN(parsedAmount) || parsedAmount <= 0) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert("Invalid Amount", "Please enter a valid amount greater than 0");
      return;
    }

    if (parsedAmount > 999999) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert("Amount Too Large", "Maximum amount is 999,999");
      return;
    }

    const selectedDate = new Date(date);
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    if (selectedDate > today) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert("Invalid Date", "Cannot add expenses for future dates");
      return;
    }

    setSaving(true);

    try {
      const expenseData: any = {
        amount: parseFloat(parsedAmount.toFixed(2)),
        category: selectedCategory,
        note: note.trim() || undefined,
        date,
      };

      if (location) {
        expenseData.latitude = location.latitude;
        expenseData.longitude = location.longitude;
        expenseData.location_name = location.name;
      }

      const { error } = isEditing
        ? await updateExpense(expenseId!, expenseData)
        : await addExpense(expenseData);

      if (error) {
        Alert.alert("Error", error.message || "Failed to save expense");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        navigation.goBack();
      }
    } catch (err: any) {
      Alert.alert("Error", "An unexpected error occurred");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setSaving(false);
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
            try {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              await deleteExpense(expenseId);
              navigation.goBack();
            } catch (err) {
              Alert.alert("Error", "Failed to delete expense");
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
  };

  const handleGetLocation = async () => {
    if (Platform.OS === "web") {
      Alert.alert("Location", "Location tracking is available in the Expo Go app on your mobile device.");
      return;
    }

    if (!locationPermission) return;

    if (!locationPermission.granted) {
      if (locationPermission.status === "denied" && !locationPermission.canAskAgain) {
        Alert.alert(
          "Location Permission Required",
          "Please enable location access in your device settings to tag expense locations.",
          [
            { text: "Cancel", style: "cancel" },
            {
              text: "Open Settings",
              onPress: async () => {
                try {
                  await Linking.openSettings();
                } catch (error) {
                  console.log("Could not open settings");
                }
              },
            },
          ]
        );
        return;
      }
      
      const { granted } = await requestLocationPermission();
      if (!granted) return;
    }

    setLoadingLocation(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    try {
      const currentLocation = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const { latitude, longitude } = currentLocation.coords;
      
      let locationName: string | undefined;
      try {
        const [address] = await Location.reverseGeocodeAsync({ latitude, longitude });
        if (address) {
          const parts = [address.street, address.city, address.region].filter(Boolean);
          locationName = parts.join(", ") || undefined;
        }
      } catch (geocodeError) {
        console.log("Geocoding failed:", geocodeError);
      }

      setLocation({ latitude, longitude, name: locationName });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err: any) {
      console.error("Location error:", err);
      Alert.alert("Error", "Could not get your location. Please try again.");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoadingLocation(false);
    }
  };

  const handleRemoveLocation = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setLocation(null);
  };

  const handleCategorySelect = (categoryName: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedCategory(categoryName);
  };

  const handleDateChange = () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    
    Alert.alert("Select Date", "", [
      { text: "Today", onPress: () => setDate(new Date().toISOString().split("T")[0]) },
      { text: "Yesterday", onPress: () => setDate(yesterday.toISOString().split("T")[0]) },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  const formatDateForDisplay = (dateStr: string) => {
    const d = new Date(dateStr);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    if (d.toDateString() === today.toDateString()) return "Today";
    if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
    
    return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  };

  const displayCategories = categories.length > 0 ? categories : [];

  return (
    <KeyboardAwareScrollViewCompat
      style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
      contentContainerStyle={{
        paddingTop: Spacing.lg,
        paddingBottom: insets.bottom + Spacing.xl,
        paddingHorizontal: Spacing.lg,
      }}
    >
      <Animated.View entering={FadeInDown.duration(300)}>
        <View style={[styles.amountCard, { backgroundColor: theme.cardBackground }]}>
          <ThemedText type="small" style={[styles.sectionLabel, { color: theme.textSecondary }]}>
            AMOUNT
          </ThemedText>
          <View style={styles.amountRow}>
            <ThemedText type="h1" style={[styles.currencySymbol, { color: theme.primary }]}>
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
              }}
              keyboardType="decimal-pad"
              containerStyle={styles.amountInputContainer}
              style={styles.amountInput}
            />
          </View>
          
          <View style={styles.quickAmounts}>
            {QUICK_AMOUNTS.map((amt) => (
              <Pressable
                key={amt}
                onPress={() => handleQuickAmount(amt)}
                style={[styles.quickAmountBtn, { backgroundColor: theme.primary + "15" }]}
              >
                <ThemedText type="small" style={{ color: theme.primary, fontWeight: "600" }}>
                  +{getCurrencySymbol()}{amt}
                </ThemedText>
              </Pressable>
            ))}
          </View>
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.duration(300).delay(50)}>
        <View style={[styles.section, { backgroundColor: theme.cardBackground }]}>
          <ThemedText type="small" style={[styles.sectionLabel, { color: theme.textSecondary }]}>
            CATEGORY
          </ThemedText>
          <View style={styles.categoryGrid}>
            {displayCategories.map((category) => {
              const catName = category.name.toLowerCase();
              const isSelected = selectedCategory.toLowerCase() === catName;
              const color = CategoryColors[catName] || CategoryColors.other;
              const icon = CategoryIcons[catName] || "tag";
              
              return (
                <Pressable
                  key={category.id}
                  onPress={() => handleCategorySelect(category.name)}
                  style={[
                    styles.categoryBtn,
                    {
                      backgroundColor: isSelected ? color : color + "15",
                      borderColor: isSelected ? color : color + "40",
                    },
                  ]}
                >
                  <Feather name={icon as any} size={18} color={isSelected ? "#FFF" : color} />
                  <ThemedText
                    type="small"
                    style={[styles.categoryText, { color: isSelected ? "#FFF" : color }]}
                  >
                    {category.name.charAt(0).toUpperCase() + category.name.slice(1)}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.duration(300).delay(100)}>
        <View style={[styles.section, { backgroundColor: theme.cardBackground }]}>
          <ThemedText type="small" style={[styles.sectionLabel, { color: theme.textSecondary }]}>
            DATE
          </ThemedText>
          <Pressable
            onPress={handleDateChange}
            style={[styles.dateButton, { borderColor: theme.inputBorder }]}
          >
            <Feather name="calendar" size={20} color={theme.primary} />
            <ThemedText type="body" style={styles.dateText}>
              {formatDateForDisplay(date)}
            </ThemedText>
            <Feather name="chevron-down" size={18} color={theme.textSecondary} />
          </Pressable>
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.duration(300).delay(150)}>
        <View style={[styles.section, { backgroundColor: theme.cardBackground }]}>
          <ThemedText type="small" style={[styles.sectionLabel, { color: theme.textSecondary }]}>
            NOTE (OPTIONAL)
          </ThemedText>
          <Input
            placeholder="What was this expense for?"
            value={note}
            onChangeText={setNote}
            multiline
            numberOfLines={2}
            style={styles.noteInput}
            containerStyle={{ marginBottom: 0 }}
          />
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.duration(300).delay(175)}>
        <View style={[styles.section, { backgroundColor: theme.cardBackground }]}>
          <ThemedText type="small" style={[styles.sectionLabel, { color: theme.textSecondary }]}>
            LOCATION (OPTIONAL)
          </ThemedText>
          {location ? (
            <View style={styles.locationDisplay}>
              <View style={styles.locationInfo}>
                <Feather name="map-pin" size={20} color={theme.primary} />
                <View style={styles.locationText}>
                  <ThemedText type="body" numberOfLines={1}>
                    {location.name || "Location saved"}
                  </ThemedText>
                  <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                    {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}
                  </ThemedText>
                </View>
              </View>
              <Pressable
                onPress={handleRemoveLocation}
                hitSlop={8}
                style={[styles.removeLocationBtn, { backgroundColor: theme.danger + "15" }]}
              >
                <Feather name="x" size={16} color={theme.danger} />
              </Pressable>
            </View>
          ) : (
            <Pressable
              onPress={handleGetLocation}
              disabled={loadingLocation}
              style={[styles.locationButton, { borderColor: theme.inputBorder }]}
            >
              {loadingLocation ? (
                <ActivityIndicator size="small" color={theme.primary} />
              ) : (
                <Feather name="map-pin" size={20} color={theme.primary} />
              )}
              <ThemedText type="body" style={styles.locationButtonText}>
                {loadingLocation ? "Getting location..." : "Add current location"}
              </ThemedText>
              <Feather name="plus" size={18} color={theme.textSecondary} />
            </Pressable>
          )}
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.duration(300).delay(200)}>
        <Button 
          onPress={handleSave} 
          disabled={saving || !amount.trim()} 
          style={styles.saveButton}
        >
          {saving ? "Saving..." : isEditing ? "Update Expense" : "Add Expense"}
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
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  sectionLabel: {
    fontWeight: "600",
    letterSpacing: 1,
    marginBottom: Spacing.sm,
  },
  amountRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  currencySymbol: {
    fontSize: 32,
    fontWeight: "700",
    marginRight: Spacing.xs,
  },
  amountInputContainer: {
    flex: 1,
    marginBottom: 0,
  },
  amountInput: {
    fontSize: 32,
    fontWeight: "700",
    height: 50,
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
  quickAmountBtn: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
  },
  section: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  categoryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  categoryBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  categoryText: {
    marginLeft: Spacing.xs,
    fontWeight: "500",
  },
  dateButton: {
    flexDirection: "row",
    alignItems: "center",
    height: Spacing.inputHeight,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  dateText: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  noteInput: {
    minHeight: 60,
    textAlignVertical: "top",
  },
  saveButton: {
    marginTop: Spacing.md,
  },
  locationButton: {
    flexDirection: "row",
    alignItems: "center",
    height: Spacing.inputHeight,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  locationButtonText: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  locationDisplay: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: Spacing.sm,
  },
  locationInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  locationText: {
    marginLeft: Spacing.md,
    flex: 1,
  },
  removeLocationBtn: {
    width: 32,
    height: 32,
    borderRadius: BorderRadius.full,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: Spacing.sm,
  },
});
