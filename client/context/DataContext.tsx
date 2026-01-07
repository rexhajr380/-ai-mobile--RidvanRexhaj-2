import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { Platform } from "react-native";
import { File } from "expo-file-system/next";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";
import { getApiUrl } from "@/lib/query-client";
import { scheduleBudgetAlertNotification } from "@/lib/notifications";

export interface Category {
  id: string;
  name: string;
  user_id: string;
  is_default: boolean;
  created_at: string;
}

export interface Expense {
  id: string;
  amount: number;
  category: string;
  note?: string;
  date: string;
  user_id: string;
  created_at: string;
  is_recurring?: boolean;
  recurring_interval?: "daily" | "weekly" | "monthly" | "yearly";
  latitude?: number;
  longitude?: number;
  location_name?: string;
}

export interface RecurringExpense {
  id: string;
  amount: number;
  category: string;
  note?: string;
  frequency: "daily" | "weekly" | "monthly" | "yearly";
  next_date: string;
  user_id: string;
  is_active: boolean;
  created_at: string;
}

export interface UserSettings {
  monthlyBudget: number;
  currency: string;
  theme: "light" | "dark" | "system";
  budgetAlertEnabled: boolean;
  budgetAlertThreshold: number;
}

export interface UserProfile {
  id: string;
  display_name: string | null;
  avatar_path: string | null;
  avatar_url: string | null;
  monthly_budget: number;
  currency: string;
  budget_alert_enabled: boolean;
  budget_alert_threshold: number;
}

interface DataContextType {
  expenses: Expense[];
  categories: Category[];
  recurringExpenses: RecurringExpense[];
  loading: boolean;
  error: string | null;
  settings: UserSettings;
  profile: UserProfile | null;
  profileLoading: boolean;
  fetchExpenses: () => Promise<void>;
  fetchCategories: () => Promise<void>;
  fetchProfile: () => Promise<void>;
  fetchRecurringExpenses: () => Promise<void>;
  addExpense: (expense: Omit<Expense, "id" | "user_id" | "created_at">) => Promise<{ error: Error | null }>;
  updateExpense: (id: string, expense: Partial<Expense>) => Promise<{ error: Error | null }>;
  deleteExpense: (id: string) => Promise<{ error: Error | null }>;
  addCategory: (name: string) => Promise<{ error: Error | null }>;
  updateCategory: (id: string, name: string) => Promise<{ error: Error | null }>;
  deleteCategory: (id: string) => Promise<{ error: Error | null }>;
  addRecurringExpense: (expense: Omit<RecurringExpense, "id" | "user_id" | "created_at">) => Promise<{ error: Error | null }>;
  updateRecurringExpense: (id: string, expense: Partial<RecurringExpense>) => Promise<{ error: Error | null }>;
  deleteRecurringExpense: (id: string) => Promise<{ error: Error | null }>;
  processRecurringExpenses: () => Promise<void>;
  updateSettings: (settings: Partial<UserSettings>) => Promise<void>;
  updateProfile: (data: { display_name?: string }) => Promise<{ error: Error | null }>;
  uploadAvatar: (uri: string) => Promise<{ error: Error | null; url?: string }>;
  getMonthlyTotal: (date?: Date) => number;
  getDailyTotals: (date?: Date) => { label: string; value: number }[];
  getCategoryBreakdown: (date?: Date) => { category: string; amount: number; percentage: number }[];
  getWeeklyComparison: () => { current: number; previous: number; percentageChange: number };
}

const defaultCategoryNames = ["food", "transport", "entertainment", "shopping", "bills", "health", "other"];

const localDefaultCategories: Category[] = defaultCategoryNames.map((name, index) => ({
  id: `local-${name}`,
  name,
  user_id: "local",
  is_default: true,
  created_at: new Date().toISOString(),
}));

const DataContext = createContext<DataContextType | undefined>(undefined);

const defaultSettings: UserSettings = {
  monthlyBudget: 2000,
  currency: "USD",
  theme: "system",
  budgetAlertEnabled: false,
  budgetAlertThreshold: 1000,
};

export function DataProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<Category[]>(localDefaultCategories);
  const [recurringExpenses, setRecurringExpenses] = useState<RecurringExpense[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [settings, setSettings] = useState<UserSettings>(defaultSettings);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const fetchProfile = useCallback(async () => {
    if (!user) return;
    
    setProfileLoading(true);
    try {
      const { data, error: fetchError } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();
      
      if (fetchError) {
        console.error("Error fetching profile:", fetchError.message);
        setProfileLoading(false);
        return;
      }
      
      if (data) {
        let avatarUrl = null;
        if (data.avatar_path) {
          const { data: urlData } = supabase.storage
            .from("profile-images")
            .getPublicUrl(data.avatar_path);
          avatarUrl = urlData?.publicUrl || null;
        }
        
        setProfile({
          id: data.id,
          display_name: data.display_name,
          avatar_path: data.avatar_path,
          avatar_url: avatarUrl,
          monthly_budget: parseFloat(data.monthly_budget) || 2000,
          currency: data.currency || "USD",
          budget_alert_enabled: data.budget_alert_enabled ?? false,
          budget_alert_threshold: parseFloat(data.budget_alert_threshold) || 1000,
        });
        
        setSettings((prev) => ({
          ...prev,
          monthlyBudget: parseFloat(data.monthly_budget) || 2000,
          currency: data.currency || "USD",
          budgetAlertEnabled: data.budget_alert_enabled ?? false,
          budgetAlertThreshold: parseFloat(data.budget_alert_threshold) || 1000,
        }));
      } else {
        setProfile({
          id: user.id,
          display_name: user.email?.split("@")[0] || "User",
          avatar_path: null,
          avatar_url: null,
          monthly_budget: defaultSettings.monthlyBudget,
          currency: defaultSettings.currency,
          budget_alert_enabled: false,
          budget_alert_threshold: defaultSettings.budgetAlertThreshold,
        });
      }
    } catch (err: any) {
      console.error("Error in fetchProfile:", err.message);
    } finally {
      setProfileLoading(false);
    }
  }, [user]);

  const updateProfile = async (data: { display_name?: string }) => {
    if (!user) return { error: new Error("Not authenticated") };
    
    try {
      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          ...data,
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id);
      
      if (updateError) throw updateError;
      await fetchProfile();
      return { error: null };
    } catch (err: any) {
      return { error: new Error(err.message) };
    }
  };

  const uploadAvatar = async (uri: string) => {
    if (!user) return { error: new Error("Not authenticated") };
    
    try {
      const fileName = `avatar-${Date.now()}.jpg`;
      console.log("Uploading avatar from URI:", uri);
      console.log("Starting avatar upload for file:", fileName);
      
      let base64Data: string;
      
      if (Platform.OS === "web") {
        console.log("Web platform: fetching blob from URI");
        const response = await fetch(uri);
        const blob = await response.blob();
        const arrayBuffer = await blob.arrayBuffer();
        const bytes = new Uint8Array(arrayBuffer);
        let binary = "";
        bytes.forEach((byte) => {
          binary += String.fromCharCode(byte);
        });
        base64Data = btoa(binary);
      } else {
        console.log("Native platform: reading file using new File API");
        const file = new File(uri);
        const bytes = await file.bytes();
        console.log("File bytes length:", bytes.length);
        let binary = "";
        bytes.forEach((byte: number) => {
          binary += String.fromCharCode(byte);
        });
        base64Data = btoa(binary);
      }
      
      console.log("Uploading via server API...");
      const apiUrl = getApiUrl();
      const uploadUrl = new URL("/api/upload-avatar", apiUrl).toString();
      
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData?.session?.access_token;
      
      if (!accessToken) {
        throw new Error("No active session");
      }
      
      const response = await fetch(uploadUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          imageData: base64Data,
          fileName,
        }),
      });
      
      const result = await response.json();
      
      if (!response.ok) {
        console.error("Server upload error:", result.error);
        throw new Error(result.error || "Upload failed");
      }
      
      console.log("Avatar upload successful:", result);
      await fetchProfile();
      return { error: null, url: result.url };
    } catch (err: any) {
      console.error("Avatar upload failed:", err);
      return { error: new Error(err.message) };
    }
  };

  const updateSettings = useCallback(async (newSettings: Partial<UserSettings>) => {
    const previousSettings = { ...settings };
    setSettings((prev) => ({ ...prev, ...newSettings }));
    
    if (user) {
      const profileUpdate: Record<string, any> = {
        id: user.id,
        display_name: profile?.display_name || user.email?.split("@")[0] || "User",
      };
      if (newSettings.monthlyBudget !== undefined) {
        profileUpdate.monthly_budget = newSettings.monthlyBudget;
      }
      if (newSettings.currency !== undefined) {
        profileUpdate.currency = newSettings.currency;
      }
      if (newSettings.budgetAlertEnabled !== undefined) {
        profileUpdate.budget_alert_enabled = newSettings.budgetAlertEnabled;
      }
      if (newSettings.budgetAlertThreshold !== undefined) {
        profileUpdate.budget_alert_threshold = newSettings.budgetAlertThreshold;
      }
      
      profileUpdate.updated_at = new Date().toISOString();
      
      const { error } = await supabase
        .from("profiles")
        .upsert(profileUpdate, { onConflict: "id" });
      
      if (error) {
        console.error("Error updating settings:", error.message);
        setSettings(previousSettings);
      }
    }
  }, [user, profile, settings]);

  const fetchExpenses = useCallback(async () => {
    if (!user) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const { data, error: fetchError } = await supabase
        .from("expenses")
        .select("*")
        .eq("user_id", user.id)
        .order("date", { ascending: false });
      
      if (fetchError) throw fetchError;
      setExpenses(data || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user]);

  const fetchCategories = useCallback(async () => {
    if (!user) {
      setCategories(localDefaultCategories);
      return;
    }
    
    setLoading(true);
    setError(null);
    
    try {
      const { data, error: fetchError } = await supabase
        .from("categories")
        .select("*")
        .eq("user_id", user.id)
        .order("is_default", { ascending: false })
        .order("name", { ascending: true });
      
      if (fetchError) throw fetchError;
      
      if (!data || data.length === 0) {
        const defaultCategoryData = defaultCategoryNames.map((name: string) => ({
          name,
          user_id: user.id,
          is_default: true,
        }));
        
        const { data: insertedData, error: insertError } = await supabase
          .from("categories")
          .insert(defaultCategoryData)
          .select();
        
        if (insertError) throw insertError;
        setCategories(insertedData || localDefaultCategories);
      } else {
        setCategories(data);
      }
    } catch (err: any) {
      setError(err.message);
      setCategories((prev) => prev.length > 0 ? prev : localDefaultCategories);
    } finally {
      setLoading(false);
    }
  }, [user]);

  const lastAlertSentRef = useRef<string | null>(null);

  const addExpense = async (expense: Omit<Expense, "id" | "user_id" | "created_at">) => {
    if (!user) return { error: new Error("Not authenticated") };
    
    try {
      const previousTotal = getMonthlyTotal();
      
      const { error: insertError } = await supabase
        .from("expenses")
        .insert({
          ...expense,
          user_id: user.id,
        });
      
      if (insertError) throw insertError;
      await fetchExpenses();
      
      const newTotal = previousTotal + expense.amount;
      const threshold = settings.budgetAlertThreshold;
      const monthKey = new Date().toISOString().slice(0, 7);
      
      if (
        settings.budgetAlertEnabled &&
        previousTotal < threshold &&
        newTotal >= threshold &&
        lastAlertSentRef.current !== monthKey
      ) {
        lastAlertSentRef.current = monthKey;
        await scheduleBudgetAlertNotification(newTotal, threshold, settings.currency);
      }
      
      return { error: null };
    } catch (err: any) {
      return { error: new Error(err.message) };
    }
  };

  const updateExpense = async (id: string, expense: Partial<Expense>) => {
    if (!user) return { error: new Error("Not authenticated") };
    
    try {
      const { error: updateError } = await supabase
        .from("expenses")
        .update(expense)
        .eq("id", id)
        .eq("user_id", user.id);
      
      if (updateError) throw updateError;
      await fetchExpenses();
      return { error: null };
    } catch (err: any) {
      return { error: new Error(err.message) };
    }
  };

  const deleteExpense = async (id: string) => {
    if (!user) return { error: new Error("Not authenticated") };
    
    try {
      const { error: deleteError } = await supabase
        .from("expenses")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id);
      
      if (deleteError) throw deleteError;
      await fetchExpenses();
      return { error: null };
    } catch (err: any) {
      return { error: new Error(err.message) };
    }
  };

  const addCategory = async (name: string) => {
    if (!user) return { error: new Error("Not authenticated") };
    
    try {
      console.log("Adding category:", name);
      const { error: insertError } = await supabase
        .from("categories")
        .insert({
          name: name.toLowerCase(),
          user_id: user.id,
          is_default: false,
        });
      
      if (insertError) {
        console.error("Add category error:", insertError);
        throw insertError;
      }
      console.log("Category added successfully");
      await fetchCategories();
      return { error: null };
    } catch (err: any) {
      console.error("Add category failed:", err);
      return { error: new Error(err.message) };
    }
  };

  const updateCategory = async (id: string, name: string) => {
    if (!user) return { error: new Error("Not authenticated") };
    
    try {
      const { error: updateError } = await supabase
        .from("categories")
        .update({ name: name.toLowerCase() })
        .eq("id", id)
        .eq("user_id", user.id)
        .eq("is_default", false);
      
      if (updateError) throw updateError;
      await fetchCategories();
      return { error: null };
    } catch (err: any) {
      return { error: new Error(err.message) };
    }
  };

  const deleteCategory = async (id: string) => {
    if (!user) return { error: new Error("Not authenticated") };
    
    try {
      const { error: deleteError } = await supabase
        .from("categories")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id)
        .eq("is_default", false);
      
      if (deleteError) throw deleteError;
      await fetchCategories();
      return { error: null };
    } catch (err: any) {
      return { error: new Error(err.message) };
    }
  };

  const fetchRecurringExpenses = useCallback(async () => {
    if (!user) return;
    
    try {
      const { data, error: fetchError } = await supabase
        .from("recurring_expenses")
        .select("*")
        .eq("user_id", user.id)
        .order("next_date", { ascending: true });
      
      if (fetchError) throw fetchError;
      setRecurringExpenses(data || []);
    } catch (err: any) {
      console.error("Error fetching recurring expenses:", err.message);
    }
  }, [user]);

  const addRecurringExpense = async (expense: Omit<RecurringExpense, "id" | "user_id" | "created_at">) => {
    if (!user) return { error: new Error("Not authenticated") };
    
    try {
      const { error: insertError } = await supabase
        .from("recurring_expenses")
        .insert({
          ...expense,
          user_id: user.id,
        });
      
      if (insertError) throw insertError;
      await fetchRecurringExpenses();
      return { error: null };
    } catch (err: any) {
      return { error: new Error(err.message) };
    }
  };

  const updateRecurringExpense = async (id: string, expense: Partial<RecurringExpense>) => {
    if (!user) return { error: new Error("Not authenticated") };
    
    try {
      const { error: updateError } = await supabase
        .from("recurring_expenses")
        .update(expense)
        .eq("id", id)
        .eq("user_id", user.id);
      
      if (updateError) throw updateError;
      await fetchRecurringExpenses();
      return { error: null };
    } catch (err: any) {
      return { error: new Error(err.message) };
    }
  };

  const deleteRecurringExpense = async (id: string) => {
    if (!user) return { error: new Error("Not authenticated") };
    
    try {
      const { error: deleteError } = await supabase
        .from("recurring_expenses")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id);
      
      if (deleteError) throw deleteError;
      await fetchRecurringExpenses();
      return { error: null };
    } catch (err: any) {
      return { error: new Error(err.message) };
    }
  };

  const getNextDate = (currentDate: string, frequency: string): string => {
    const date = new Date(currentDate);
    switch (frequency) {
      case "daily":
        date.setDate(date.getDate() + 1);
        break;
      case "weekly":
        date.setDate(date.getDate() + 7);
        break;
      case "monthly":
        date.setMonth(date.getMonth() + 1);
        break;
      case "yearly":
        date.setFullYear(date.getFullYear() + 1);
        break;
    }
    return date.toISOString().split("T")[0];
  };

  const processRecurringExpenses = useCallback(async () => {
    if (!user) return;
    
    const today = new Date().toISOString().split("T")[0];
    const dueExpenses = recurringExpenses.filter(
      (re) => re.is_active && re.next_date <= today
    );
    
    for (const recurring of dueExpenses) {
      try {
        const { error: insertError } = await supabase
          .from("expenses")
          .insert({
            amount: recurring.amount,
            category: recurring.category,
            note: recurring.note ? `[Recurring] ${recurring.note}` : "[Recurring]",
            date: recurring.next_date,
            user_id: user.id,
          });
        
        if (insertError) throw insertError;
        
        const nextDate = getNextDate(recurring.next_date, recurring.frequency);
        await supabase
          .from("recurring_expenses")
          .update({ next_date: nextDate })
          .eq("id", recurring.id)
          .eq("user_id", user.id);
      } catch (err: any) {
        console.error("Error processing recurring expense:", err.message);
      }
    }
    
    if (dueExpenses.length > 0) {
      await fetchExpenses();
      await fetchRecurringExpenses();
    }
  }, [user, recurringExpenses, fetchExpenses]);

  const getMonthlyTotal = (date: Date = new Date()) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    
    return expenses
      .filter((expense) => {
        const expenseDate = new Date(expense.date);
        return (
          expenseDate.getFullYear() === year &&
          expenseDate.getMonth() === month
        );
      })
      .reduce((total, expense) => total + expense.amount, 0);
  };

  const getCategoryBreakdown = (date: Date = new Date()) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    
    const monthlyExpenses = expenses.filter((expense) => {
      const expenseDate = new Date(expense.date);
      return (
        expenseDate.getFullYear() === year &&
        expenseDate.getMonth() === month
      );
    });
    
    const total = monthlyExpenses.reduce((sum, exp) => sum + exp.amount, 0);
    
    const categoryTotals: Record<string, number> = {};
    monthlyExpenses.forEach((expense) => {
      const cat = expense.category.toLowerCase();
      categoryTotals[cat] = (categoryTotals[cat] || 0) + expense.amount;
    });
    
    return Object.entries(categoryTotals)
      .map(([category, amount]) => ({
        category,
        amount,
        percentage: total > 0 ? (amount / total) * 100 : 0,
      }))
      .sort((a, b) => b.amount - a.amount);
  };

  const getDailyTotals = (date: Date = new Date()) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    const dailyTotals: Record<number, number> = {};
    
    expenses.forEach((expense) => {
      const expenseDate = new Date(expense.date);
      if (expenseDate.getFullYear() === year && expenseDate.getMonth() === month) {
        const day = expenseDate.getDate();
        dailyTotals[day] = (dailyTotals[day] || 0) + expense.amount;
      }
    });

    const today = new Date();
    const currentDay = today.getFullYear() === year && today.getMonth() === month 
      ? today.getDate() 
      : daysInMonth;

    const numPoints = Math.min(7, currentDay);
    const startDay = Math.max(1, currentDay - numPoints + 1);
    
    const result: { label: string; value: number }[] = [];
    for (let d = startDay; d <= currentDay; d++) {
      result.push({
        label: d.toString(),
        value: dailyTotals[d] || 0,
      });
    }
    
    return result;
  };

  const getWeeklyComparison = () => {
    const today = new Date();
    const startOfThisWeek = new Date(today);
    startOfThisWeek.setDate(today.getDate() - today.getDay());
    startOfThisWeek.setHours(0, 0, 0, 0);
    
    const startOfLastWeek = new Date(startOfThisWeek);
    startOfLastWeek.setDate(startOfLastWeek.getDate() - 7);
    
    let current = 0;
    let previous = 0;
    
    expenses.forEach((expense) => {
      const expenseDate = new Date(expense.date);
      if (expenseDate >= startOfThisWeek) {
        current += expense.amount;
      } else if (expenseDate >= startOfLastWeek && expenseDate < startOfThisWeek) {
        previous += expense.amount;
      }
    });
    
    const percentageChange = previous > 0 
      ? ((current - previous) / previous) * 100 
      : current > 0 ? 100 : 0;
    
    return { current, previous, percentageChange };
  };

  useEffect(() => {
    if (user) {
      fetchExpenses();
      fetchCategories();
      fetchProfile();
      fetchRecurringExpenses();
    } else {
      setExpenses([]);
      setCategories(localDefaultCategories);
      setRecurringExpenses([]);
      setProfile(null);
    }
  }, [user, fetchExpenses, fetchCategories, fetchProfile, fetchRecurringExpenses]);

  const hasProcessedRef = useRef(false);

  useEffect(() => {
    if (user && recurringExpenses.length > 0 && !hasProcessedRef.current) {
      hasProcessedRef.current = true;
      processRecurringExpenses();
    }
  }, [user, recurringExpenses, processRecurringExpenses]);

  useEffect(() => {
    if (!user) {
      hasProcessedRef.current = false;
    }
  }, [user]);

  return (
    <DataContext.Provider
      value={{
        expenses,
        categories,
        recurringExpenses,
        loading,
        error,
        settings,
        profile,
        profileLoading,
        fetchExpenses,
        fetchCategories,
        fetchProfile,
        fetchRecurringExpenses,
        addExpense,
        updateExpense,
        deleteExpense,
        addCategory,
        updateCategory,
        deleteCategory,
        addRecurringExpense,
        updateRecurringExpense,
        deleteRecurringExpense,
        processRecurringExpenses,
        updateSettings,
        updateProfile,
        uploadAvatar,
        getMonthlyTotal,
        getDailyTotals,
        getCategoryBreakdown,
        getWeeklyComparison,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const context = useContext(DataContext);
  if (context === undefined) {
    throw new Error("useData must be used within a DataProvider");
  }
  return context;
}
