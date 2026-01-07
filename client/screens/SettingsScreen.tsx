import React from "react";
import { View, StyleSheet, ScrollView, Alert, Pressable } from "react-native";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/context/AuthContext";
import { Spacing, BorderRadius } from "@/constants/theme";

interface SettingsItemProps {
  icon: string;
  title: string;
  subtitle?: string;
  onPress?: () => void;
  danger?: boolean;
  showArrow?: boolean;
}

function SettingsItem({
  icon,
  title,
  subtitle,
  onPress,
  danger = false,
  showArrow = true,
}: SettingsItemProps) {
  const { theme } = useTheme();
  const iconColor = danger ? theme.danger : theme.text;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.settingsItem,
        {
          backgroundColor: theme.cardBackground,
          opacity: pressed ? 0.7 : 1,
        },
      ]}
    >
      <View
        style={[
          styles.iconContainer,
          { backgroundColor: danger ? theme.danger + "15" : theme.backgroundSecondary },
        ]}
      >
        <Feather name={icon as any} size={20} color={iconColor} />
      </View>
      <View style={styles.itemContent}>
        <ThemedText
          type="body"
          style={[styles.itemTitle, { color: danger ? theme.danger : theme.text }]}
        >
          {title}
        </ThemedText>
        {subtitle ? (
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      {showArrow && onPress ? (
        <Feather name="chevron-right" size={20} color={theme.textSecondary} />
      ) : null}
    </Pressable>
  );
}

export default function SettingsScreen() {
  const { theme } = useTheme();
  const { user, signOut } = useAuth();
  const tabBarHeight = useBottomTabBarHeight();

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
                    Alert.alert(
                      "Contact Support",
                      "To delete your account, please contact support."
                    );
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
      <View style={styles.profileSection}>
        <View style={[styles.avatar, { backgroundColor: theme.primary }]}>
          <ThemedText type="h2" style={styles.avatarText}>
            {getUserInitials()}
          </ThemedText>
        </View>
        <ThemedText type="body" style={styles.email}>
          {user?.email || "Not signed in"}
        </ThemedText>
      </View>

      <View style={styles.section}>
        <ThemedText type="small" style={[styles.sectionTitle, { color: theme.textSecondary }]}>
          Account
        </ThemedText>
        <View style={[styles.sectionContent, { backgroundColor: theme.cardBackground }]}>
          <SettingsItem
            icon="mail"
            title="Email"
            subtitle={user?.email}
            showArrow={false}
          />
        </View>
      </View>

      <View style={styles.section}>
        <ThemedText type="small" style={[styles.sectionTitle, { color: theme.textSecondary }]}>
          About
        </ThemedText>
        <View style={[styles.sectionContent, { backgroundColor: theme.cardBackground }]}>
          <SettingsItem
            icon="info"
            title="Version"
            subtitle="1.0.0"
            showArrow={false}
          />
          <View style={[styles.separator, { backgroundColor: theme.border }]} />
          <SettingsItem
            icon="heart"
            title="Made with Budget Manager"
            showArrow={false}
          />
        </View>
      </View>

      <View style={styles.section}>
        <ThemedText type="small" style={[styles.sectionTitle, { color: theme.textSecondary }]}>
          Actions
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
            icon="trash-2"
            title="Delete Account"
            onPress={handleDeleteAccount}
            danger
          />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  profileSection: {
    alignItems: "center",
    paddingVertical: Spacing.xl,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  avatarText: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  email: {
    fontWeight: "500",
  },
  section: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    marginBottom: Spacing.sm,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginLeft: Spacing.xs,
  },
  sectionContent: {
    borderRadius: BorderRadius.md,
    overflow: "hidden",
  },
  settingsItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
  },
  iconContainer: {
    width: 36,
    height: 36,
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
    marginLeft: Spacing.lg + 36 + Spacing.md,
  },
});
