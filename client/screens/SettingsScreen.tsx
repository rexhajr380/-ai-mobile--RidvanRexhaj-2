import React, { useState, useEffect } from "react";
import { View, StyleSheet, ScrollView, Alert, Pressable, Switch, TextInput, ActivityIndicator, Platform } from "react-native";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { Image } from "expo-image";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { ThemedText } from "@/components/ThemedText";
import { GlassCard } from "@/components/GlassCard";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { Spacing, BorderRadius } from "@/constants/theme";
import { requestNotificationPermission, checkNotificationPermission } from "@/lib/notifications";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

interface SettingsItemProps {
  icon: string;
  title: string;
  subtitle?: string;
  onPress?: () => void;
  danger?: boolean;
  showArrow?: boolean;
  rightElement?: React.ReactNode;
}

function SettingsItem({
  icon,
  title,
  subtitle,
  onPress,
  danger = false,
  showArrow = true,
  rightElement,
}: SettingsItemProps) {
  const { theme } = useTheme();
  const iconColor = danger ? theme.danger : theme.primary;

  const content = (
    <>
      <View
        style={[
          styles.iconContainer,
          { backgroundColor: danger ? theme.danger + "15" : theme.primary + "15" },
        ]}
      >
        <Feather name={icon as any} size={18} color={iconColor} />
      </View>
      <View style={styles.itemContent}>
        <ThemedText
          type="body"
          style={[styles.itemTitle, { color: danger ? theme.danger : theme.text }]}
        >
          {title}
        </ThemedText>
        {subtitle ? (
          <ThemedText type="caption" style={{ color: theme.textSecondary }}>
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      {rightElement}
      {showArrow && onPress && !rightElement ? (
        <Feather name="chevron-right" size={18} color={theme.textSecondary} />
      ) : null}
    </>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onPress();
        }}
        style={({ pressed }) => [
          styles.settingsItem,
          { opacity: pressed ? 0.7 : 1 },
        ]}
      >
        {content}
      </Pressable>
    );
  }

  return <View style={styles.settingsItem}>{content}</View>;
}

const currencies = [
  { code: "USD", symbol: "$", name: "US Dollar" },
  { code: "EUR", symbol: "\u20AC", name: "Euro" },
  { code: "GBP", symbol: "\u00A3", name: "British Pound" },
  { code: "JPY", symbol: "\u00A5", name: "Japanese Yen" },
  { code: "CAD", symbol: "C$", name: "Canadian Dollar" },
  { code: "AUD", symbol: "A$", name: "Australian Dollar" },
];

export default function SettingsScreen() {
  const { theme, isDark, toggleTheme } = useTheme();
  const { user, signOut } = useAuth();
  const { settings, updateSettings, expenses, recurringExpenses, profile, profileLoading, uploadAvatar } = useData();
  const tabBarHeight = useBottomTabBarHeight();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [showBudgetInput, setShowBudgetInput] = useState(false);
  const [budgetValue, setBudgetValue] = useState(settings.monthlyBudget.toString());
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [showAlertThresholdInput, setShowAlertThresholdInput] = useState(false);
  const [alertThresholdValue, setAlertThresholdValue] = useState(settings.budgetAlertThreshold.toString());
  const [notificationPermissionGranted, setNotificationPermissionGranted] = useState(false);

  useEffect(() => {
    checkNotificationPermission().then(setNotificationPermissionGranted);
  }, []);

  useEffect(() => {
    setAlertThresholdValue(settings.budgetAlertThreshold.toString());
  }, [settings.budgetAlertThreshold]);

  const handlePickImage = async () => {
    try {
      if (Platform.OS !== "web") {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== "granted") {
          Alert.alert(
            "Permission Required",
            "Please allow access to your photo library to change your profile picture.",
            [{ text: "OK" }]
          );
          return;
        }
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });

      if (!result.canceled && result.assets[0]) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        setUploadingAvatar(true);
        
        console.log("Uploading avatar from URI:", result.assets[0].uri);
        const { error } = await uploadAvatar(result.assets[0].uri);
        
        if (error) {
          console.error("Avatar upload error:", error.message);
          Alert.alert("Upload Failed", error.message);
        } else {
          console.log("Avatar upload successful");
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
        
        setUploadingAvatar(false);
      }
    } catch (err: any) {
      console.error("Image picker error:", err);
      Alert.alert("Error", "Failed to pick image");
      setUploadingAvatar(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      "Log Out",
      "Are you sure you want to log out?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Log Out",
          style: "destructive",
          onPress: async () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            await signOut();
          },
        },
      ]
    );
  };

  const handleCurrencyChange = () => {
    Alert.alert(
      "Select Currency",
      "Choose your preferred currency",
      currencies.map((currency) => ({
        text: `${currency.symbol} ${currency.code}`,
        onPress: () => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          updateSettings({ currency: currency.code });
        },
      }))
    );
  };

  const handleBudgetSave = () => {
    const value = parseFloat(budgetValue);
    if (!isNaN(value) && value > 0) {
      updateSettings({ monthlyBudget: value });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    setShowBudgetInput(false);
  };

  const handleAlertThresholdSave = () => {
    const value = parseFloat(alertThresholdValue);
    if (!isNaN(value) && value > 0) {
      updateSettings({ budgetAlertThreshold: value });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    setShowAlertThresholdInput(false);
  };

  const handleToggleBudgetAlert = async (enabled: boolean) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    if (enabled && !notificationPermissionGranted) {
      const granted = await requestNotificationPermission();
      setNotificationPermissionGranted(granted);
      
      if (!granted) {
        Alert.alert(
          "Notification Permission Required",
          "Please enable notifications to receive budget alerts.",
          [{ text: "OK" }]
        );
        return;
      }
    }
    
    updateSettings({ budgetAlertEnabled: enabled });
  };

  const handleExportData = () => {
    const csvHeader = "Date,Category,Amount,Note\n";
    const csvData = expenses
      .map((e) => `${e.date},${e.category},${e.amount},"${e.note || ""}"`)
      .join("\n");
    
    Alert.alert(
      "Export Data",
      `Ready to export ${expenses.length} expenses.\n\nThis feature will be available in the next update.`,
      [{ text: "OK" }]
    );
  };

  const handleClearData = () => {
    Alert.alert(
      "Clear All Data",
      "This will delete all your expenses. This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear All",
          style: "destructive",
          onPress: () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            Alert.alert("Info", "Contact support to clear all data.");
          },
        },
      ]
    );
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      "Delete Account",
      "This action cannot be undone. All your data will be permanently deleted.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            Alert.alert(
              "Are you absolutely sure?",
              "This will permanently delete your account and all associated data.",
              [
                { text: "Cancel", style: "cancel" },
                {
                  text: "Delete Forever",
                  style: "destructive",
                  onPress: () => {
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                    Alert.alert("Contact Support", "To delete your account, please contact support.");
                  },
                },
              ]
            );
          },
        },
      ]
    );
  };

  const getUserInitials = () => {
    if (!user?.email) return "?";
    return user.email.charAt(0).toUpperCase();
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: settings.currency,
      minimumFractionDigits: 0,
    }).format(value);
  };

  const currentCurrency = currencies.find((c) => c.code === settings.currency) || currencies[0];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
      contentContainerStyle={{
        paddingTop: Spacing.lg,
        paddingBottom: tabBarHeight + Spacing.xl,
        paddingHorizontal: Spacing.lg,
      }}
      showsVerticalScrollIndicator={false}
    >
      <Animated.View entering={FadeInDown.duration(400).delay(0)}>
        <GlassCard gradient style={styles.profileCard}>
          <Pressable 
            onPress={handlePickImage}
            style={({ pressed }) => [
              styles.avatarContainer,
              { opacity: pressed ? 0.8 : 1 },
            ]}
          >
            {profile?.avatar_url ? (
              <Image
                source={{ uri: profile.avatar_url }}
                style={[styles.avatar, styles.avatarImage]}
                contentFit="cover"
              />
            ) : (
              <View style={[styles.avatar, { backgroundColor: theme.primary }]}>
                <ThemedText type="h2" style={styles.avatarText}>
                  {getUserInitials()}
                </ThemedText>
              </View>
            )}
            {uploadingAvatar || profileLoading ? (
              <View style={styles.avatarOverlay}>
                <ActivityIndicator color="#FFFFFF" />
              </View>
            ) : (
              <View style={[styles.avatarEditBadge, { backgroundColor: theme.primary }]}>
                <Feather name="camera" size={12} color="#FFFFFF" />
              </View>
            )}
          </Pressable>
          <ThemedText type="h4" style={styles.userName}>
            {profile?.display_name || user?.email?.split("@")[0] || "User"}
          </ThemedText>
          <ThemedText type="caption" style={{ color: theme.textSecondary }}>
            {user?.email || "Not signed in"}
          </ThemedText>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <ThemedText type="h4" style={{ color: theme.primary }}>
                {expenses.length}
              </ThemedText>
              <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                Expenses
              </ThemedText>
            </View>
            <View style={[styles.statDivider, { backgroundColor: theme.border }]} />
            <View style={styles.statItem}>
              <ThemedText type="h4" style={{ color: theme.primary }}>
                {formatCurrency(settings.monthlyBudget)}
              </ThemedText>
              <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                Budget
              </ThemedText>
            </View>
          </View>
        </GlassCard>
      </Animated.View>

      <Animated.View entering={FadeInDown.duration(400).delay(100)}>
        <View style={styles.section}>
          <ThemedText type="small" style={[styles.sectionTitle, { color: theme.textSecondary }]}>
            Budget
          </ThemedText>
          <View style={[styles.sectionContent, { backgroundColor: theme.cardBackground }]}>
            <SettingsItem
              icon="target"
              title="Monthly Budget"
              subtitle={formatCurrency(settings.monthlyBudget)}
              onPress={() => {
                setBudgetValue(settings.monthlyBudget.toString());
                setShowBudgetInput(true);
              }}
            />
            {showBudgetInput ? (
              <Animated.View 
                entering={FadeIn.duration(200)}
                style={[styles.budgetInputContainer, { borderTopColor: theme.border }]}
              >
                <TextInput
                  style={[styles.budgetInput, { color: theme.text, borderColor: theme.inputBorder }]}
                  value={budgetValue}
                  onChangeText={setBudgetValue}
                  keyboardType="numeric"
                  placeholder="Enter budget"
                  placeholderTextColor={theme.textSecondary}
                  autoFocus
                />
                <Pressable
                  onPress={handleBudgetSave}
                  style={[styles.budgetSaveButton, { backgroundColor: theme.primary }]}
                >
                  <ThemedText type="small" style={{ color: "#FFFFFF" }}>
                    Save
                  </ThemedText>
                </Pressable>
              </Animated.View>
            ) : null}
            <View style={[styles.separator, { backgroundColor: theme.border }]} />
            <SettingsItem
              icon="dollar-sign"
              title="Currency"
              subtitle={`${currentCurrency.symbol} ${currentCurrency.name}`}
              onPress={handleCurrencyChange}
            />
            <View style={[styles.separator, { backgroundColor: theme.border }]} />
            <SettingsItem
              icon="repeat"
              title="Recurring Expenses"
              subtitle={`${recurringExpenses.filter(e => e.is_active).length} active`}
              onPress={() => navigation.navigate("RecurringExpenses")}
            />
          </View>
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.duration(400).delay(150)}>
        <View style={styles.section}>
          <ThemedText type="small" style={[styles.sectionTitle, { color: theme.textSecondary }]}>
            Budget Alerts
          </ThemedText>
          <View style={[styles.sectionContent, { backgroundColor: theme.cardBackground }]}>
            <SettingsItem
              icon="bell"
              title="Enable Budget Alerts"
              subtitle="Get notified when spending reaches threshold"
              rightElement={
                <Switch
                  value={settings.budgetAlertEnabled}
                  onValueChange={handleToggleBudgetAlert}
                  trackColor={{ false: theme.border, true: theme.primary + "60" }}
                  thumbColor={settings.budgetAlertEnabled ? theme.primary : theme.backgroundSecondary}
                />
              }
              showArrow={false}
            />
            {settings.budgetAlertEnabled ? (
              <>
                <View style={[styles.separator, { backgroundColor: theme.border }]} />
                <SettingsItem
                  icon="alert-triangle"
                  title="Alert Threshold"
                  subtitle={formatCurrency(settings.budgetAlertThreshold)}
                  onPress={() => {
                    setAlertThresholdValue(settings.budgetAlertThreshold.toString());
                    setShowAlertThresholdInput(true);
                  }}
                />
                {showAlertThresholdInput ? (
                  <Animated.View 
                    entering={FadeIn.duration(200)}
                    style={[styles.budgetInputContainer, { borderTopColor: theme.border }]}
                  >
                    <TextInput
                      style={[styles.budgetInput, { color: theme.text, borderColor: theme.inputBorder }]}
                      value={alertThresholdValue}
                      onChangeText={setAlertThresholdValue}
                      keyboardType="numeric"
                      placeholder="Enter threshold"
                      placeholderTextColor={theme.textSecondary}
                      autoFocus
                    />
                    <Pressable
                      onPress={handleAlertThresholdSave}
                      style={[styles.budgetSaveButton, { backgroundColor: theme.primary }]}
                    >
                      <ThemedText type="small" style={{ color: "#FFFFFF" }}>
                        Save
                      </ThemedText>
                    </Pressable>
                  </Animated.View>
                ) : null}
              </>
            ) : null}
          </View>
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.duration(400).delay(200)}>
        <View style={styles.section}>
          <ThemedText type="small" style={[styles.sectionTitle, { color: theme.textSecondary }]}>
            Appearance
          </ThemedText>
          <View style={[styles.sectionContent, { backgroundColor: theme.cardBackground }]}>
            <SettingsItem
              icon="moon"
              title="Dark Mode"
              subtitle={isDark ? "On" : "Off"}
              rightElement={
                <Switch
                  value={isDark}
                  onValueChange={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    toggleTheme();
                  }}
                  trackColor={{ false: theme.border, true: theme.primary + "60" }}
                  thumbColor={isDark ? theme.primary : theme.backgroundSecondary}
                />
              }
              showArrow={false}
            />
          </View>
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.duration(400).delay(300)}>
        <View style={styles.section}>
          <ThemedText type="small" style={[styles.sectionTitle, { color: theme.textSecondary }]}>
            Data
          </ThemedText>
          <View style={[styles.sectionContent, { backgroundColor: theme.cardBackground }]}>
            <SettingsItem
              icon="download"
              title="Export Data"
              subtitle="Download your expenses as CSV"
              onPress={handleExportData}
            />
            <View style={[styles.separator, { backgroundColor: theme.border }]} />
            <SettingsItem
              icon="trash"
              title="Clear All Data"
              onPress={handleClearData}
              danger
            />
          </View>
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.duration(400).delay(400)}>
        <View style={styles.section}>
          <ThemedText type="small" style={[styles.sectionTitle, { color: theme.textSecondary }]}>
            Account
          </ThemedText>
          <View style={[styles.sectionContent, { backgroundColor: theme.cardBackground }]}>
            <SettingsItem
              icon="log-out"
              title="Log Out"
              onPress={handleLogout}
              danger
            />
            <View style={[styles.separator, { backgroundColor: theme.border }]} />
            <SettingsItem
              icon="user-x"
              title="Delete Account"
              onPress={handleDeleteAccount}
              danger
            />
          </View>
        </View>
      </Animated.View>

      <Animated.View 
        entering={FadeInDown.duration(400).delay(500)}
        style={styles.footer}
      >
        <ThemedText type="caption" style={{ color: theme.textSecondary, textAlign: "center" }}>
          Budget Manager v1.0.0
        </ThemedText>
        <ThemedText type="caption" style={{ color: theme.textSecondary, textAlign: "center", marginTop: 4 }}>
          Made with care
        </ThemedText>
      </Animated.View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  profileCard: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.lg,
  },
  avatarContainer: {
    position: "relative",
    marginBottom: Spacing.lg,
    alignSelf: "center",
  },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarImage: {
    overflow: "hidden",
  },
  avatarOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 48,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarEditBadge: {
    position: "absolute",
    bottom: 2,
    right: 2,
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: "#FFFFFF",
  },
  avatarText: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  userName: {
    marginBottom: 4,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: Spacing.lg,
    paddingTop: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.05)",
  },
  statItem: {
    alignItems: "center",
    paddingHorizontal: Spacing.xl,
  },
  statDivider: {
    width: 1,
    height: 32,
  },
  section: {
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    marginBottom: Spacing.sm,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginLeft: Spacing.xs,
  },
  sectionContent: {
    borderRadius: BorderRadius.lg,
    overflow: "hidden",
  },
  settingsItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    paddingVertical: Spacing.lg,
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: BorderRadius.sm,
    justifyContent: "center",
    alignItems: "center",
    marginRight: Spacing.md,
  },
  itemContent: {
    flex: 1,
  },
  itemTitle: {
    fontWeight: "500",
  },
  separator: {
    height: 1,
    marginLeft: Spacing.md + 32 + Spacing.md,
  },
  budgetInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    gap: Spacing.sm,
    borderTopWidth: 1,
  },
  budgetInput: {
    flex: 1,
    height: 40,
    borderWidth: 1,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.md,
    fontSize: 16,
  },
  budgetSaveButton: {
    height: 40,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.sm,
    justifyContent: "center",
    alignItems: "center",
  },
  footer: {
    paddingVertical: Spacing.xl,
  },
});
