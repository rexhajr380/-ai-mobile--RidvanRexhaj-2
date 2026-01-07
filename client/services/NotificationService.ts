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

export interface NotificationSettings {
  budgetAlerts: boolean;
  spendingAlerts: boolean;
  expoPushToken: string | null;
}

const defaultSettings: NotificationSettings = {
  budgetAlerts: true,
  spendingAlerts: true,
  expoPushToken: null,
};

class NotificationService {
  private settings: NotificationSettings = defaultSettings;
  private isInitialized = false;
  private permissionGranted = false;

  async initialize(): Promise<string | null> {
    if (this.isInitialized) return this.settings.expoPushToken;

    try {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== "granted") {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== "granted") {
        console.log("Push notification permission not granted");
        this.permissionGranted = false;
        this.isInitialized = true;
        return null;
      }

      this.permissionGranted = true;

      if (Platform.OS === "android") {
        await Notifications.setNotificationChannelAsync("budget-alerts", {
          name: "Budget Alerts",
          importance: Notifications.AndroidImportance.HIGH,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: "#FF231F7C",
        });
      }

      const projectId = Constants.expoConfig?.extra?.eas?.projectId;
      
      if (projectId) {
        try {
          const token = await Notifications.getExpoPushTokenAsync({
            projectId,
          });
          this.settings.expoPushToken = token.data;
        } catch (tokenError) {
          console.log("Could not get push token (expected in Expo Go):", tokenError);
        }
      } else {
        console.log("No EAS projectId found, push tokens not available (expected in Expo Go)");
      }

      this.isInitialized = true;
      return this.settings.expoPushToken;
    } catch (error) {
      console.error("Error initializing notifications:", error);
      this.isInitialized = true;
      return null;
    }
  }

  isPermissionGranted(): boolean {
    return this.permissionGranted;
  }

  hasInitialized(): boolean {
    return this.isInitialized;
  }

  async sendBudgetExceededNotification(
    currentSpent: number,
    budget: number,
    currency: string
  ): Promise<void> {
    if (!this.settings.budgetAlerts || !this.permissionGranted) return;

    const percentageOver = ((currentSpent - budget) / budget * 100).toFixed(0);
    const currencySymbol = this.getCurrencySymbol(currency);

    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Budget Limit Exceeded",
        body: `You've spent ${currencySymbol}${currentSpent.toFixed(2)} this month, which is ${percentageOver}% over your ${currencySymbol}${budget.toFixed(2)} budget.`,
        data: { type: "budget_exceeded" },
        sound: true,
      },
      trigger: null,
    });
  }

  async sendBudgetWarningNotification(
    currentSpent: number,
    budget: number,
    currency: string,
    percentage: number
  ): Promise<void> {
    if (!this.settings.budgetAlerts || !this.permissionGranted) return;

    const currencySymbol = this.getCurrencySymbol(currency);

    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Budget Warning",
        body: `You've used ${percentage.toFixed(0)}% of your monthly budget (${currencySymbol}${currentSpent.toFixed(2)} of ${currencySymbol}${budget.toFixed(2)}).`,
        data: { type: "budget_warning" },
        sound: true,
      },
      trigger: null,
    });
  }

  async sendLargeExpenseNotification(
    amount: number,
    category: string,
    currency: string
  ): Promise<void> {
    if (!this.settings.spendingAlerts || !this.permissionGranted) return;

    const currencySymbol = this.getCurrencySymbol(currency);
    const categoryTitle = category.charAt(0).toUpperCase() + category.slice(1);

    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Large Expense Recorded",
        body: `You just spent ${currencySymbol}${amount.toFixed(2)} on ${categoryTitle}. Consider if this was a necessary purchase.`,
        data: { type: "large_expense" },
        sound: true,
      },
      trigger: null,
    });
  }

  async sendDailySpendingAlertNotification(
    dailyTotal: number,
    dailyAverage: number,
    currency: string
  ): Promise<void> {
    if (!this.settings.spendingAlerts || !this.permissionGranted) return;

    const currencySymbol = this.getCurrencySymbol(currency);
    const percentageOver = ((dailyTotal - dailyAverage) / dailyAverage * 100).toFixed(0);

    await Notifications.scheduleNotificationAsync({
      content: {
        title: "High Daily Spending",
        body: `Today's spending (${currencySymbol}${dailyTotal.toFixed(2)}) is ${percentageOver}% higher than your daily average of ${currencySymbol}${dailyAverage.toFixed(2)}.`,
        data: { type: "daily_alert" },
        sound: true,
      },
      trigger: null,
    });
  }

  updateSettings(newSettings: Partial<NotificationSettings>): void {
    this.settings = { ...this.settings, ...newSettings };
  }

  getSettings(): NotificationSettings {
    return { ...this.settings };
  }

  private getCurrencySymbol(currency: string): string {
    const symbols: Record<string, string> = {
      USD: "$",
      EUR: "\u20AC",
      GBP: "\u00A3",
      JPY: "\u00A5",
      CAD: "C$",
      AUD: "A$",
    };
    return symbols[currency] || "$";
  }
}

export const notificationService = new NotificationService();
