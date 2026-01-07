import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import Constants from "expo-constants";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function registerForPushNotificationsAsync(): Promise<string | null> {
  let token: string | null = null;

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("budget-alerts", {
      name: "Budget Alerts",
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#10B981",
    });
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== "granted") {
    console.log("Failed to get push token for push notification!");
    return null;
  }

  try {
    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (projectId) {
      const pushToken = await Notifications.getExpoPushTokenAsync({ projectId });
      token = pushToken.data;
    }
  } catch (error) {
    console.log("Error getting push token:", error);
  }

  return token;
}

export async function requestNotificationPermission(): Promise<boolean> {
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  
  if (existingStatus === "granted") {
    return true;
  }

  const { status } = await Notifications.requestPermissionsAsync();
  return status === "granted";
}

export async function checkNotificationPermission(): Promise<boolean> {
  const { status } = await Notifications.getPermissionsAsync();
  return status === "granted";
}

export async function scheduleBudgetAlertNotification(
  currentSpending: number,
  threshold: number,
  currency: string
): Promise<void> {
  const formatCurrency = (value: number) => {
    const symbols: Record<string, string> = {
      USD: "$", EUR: "\u20AC", GBP: "\u00A3", JPY: "\u00A5", CAD: "C$", AUD: "A$",
    };
    const symbol = symbols[currency] || "$";
    return `${symbol}${value.toLocaleString()}`;
  };

  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Budget Alert",
      body: `You've spent ${formatCurrency(currentSpending)}, reaching your ${formatCurrency(threshold)} alert threshold.`,
      data: { type: "budget-alert" },
      sound: true,
    },
    trigger: null,
  });
}

export async function sendBudgetExceededNotification(
  currentSpending: number,
  budget: number,
  currency: string
): Promise<void> {
  const formatCurrency = (value: number) => {
    const symbols: Record<string, string> = {
      USD: "$", EUR: "\u20AC", GBP: "\u00A3", JPY: "\u00A5", CAD: "C$", AUD: "A$",
    };
    const symbol = symbols[currency] || "$";
    return `${symbol}${value.toLocaleString()}`;
  };

  const overAmount = currentSpending - budget;

  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Budget Exceeded",
      body: `You've exceeded your monthly budget by ${formatCurrency(overAmount)}. Total spent: ${formatCurrency(currentSpending)}.`,
      data: { type: "budget-exceeded" },
      sound: true,
    },
    trigger: null,
  });
}

export function addNotificationReceivedListener(
  callback: (notification: Notifications.Notification) => void
): Notifications.EventSubscription {
  return Notifications.addNotificationReceivedListener(callback);
}

export function addNotificationResponseReceivedListener(
  callback: (response: Notifications.NotificationResponse) => void
): Notifications.EventSubscription {
  return Notifications.addNotificationResponseReceivedListener(callback);
}
