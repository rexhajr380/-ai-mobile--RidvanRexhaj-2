import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";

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
}

export interface UserSettings {
  monthlyBudget: number;
  currency: string;
  theme: "light" | "dark" | "system";
}

interface DataContextType {
  expenses: Expense[];
  categories: Category[];
  loading: boolean;
  error: string | null;
  settings: UserSettings;
  fetchExpenses: () => Promise<void>;
  fetchCategories: () => Promise<void>;
  addExpense: (expense: Omit<Expense, "id" | "user_id" | "created_at">) => Promise<{ error: Error | null }>;
  updateExpense: (id: string, expense: Partial<Expense>) => Promise<{ error: Error | null }>;
  deleteExpense: (id: string) => Promise<{ error: Error | null }>;
  addCategory: (name: string) => Promise<{ error: Error | null }>;
  updateCategory: (id: string, name: string) => Promise<{ error: Error | null }>;
  deleteCategory: (id: string) => Promise<{ error: Error | null }>;
  updateSettings: (settings: Partial<UserSettings>) => void;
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
};

export function DataProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<Category[]>(localDefaultCategories);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [settings, setSettings] = useState<UserSettings>(defaultSettings);

  const updateSettings = useCallback((newSettings: Partial<UserSettings>) => {
    setSettings((prev) => ({ ...prev, ...newSettings }));
  }, []);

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

  const addExpense = async (expense: Omit<Expense, "id" | "user_id" | "created_at">) => {
    if (!user) return { error: new Error("Not authenticated") };
    
    try {
      const { error: insertError } = await supabase
        .from("expenses")
        .insert({
          ...expense,
          user_id: user.id,
        });
      
      if (insertError) throw insertError;
      await fetchExpenses();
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
      const { error: insertError } = await supabase
        .from("categories")
        .insert({
          name: name.toLowerCase(),
          user_id: user.id,
          is_default: false,
        });
      
      if (insertError) throw insertError;
      await fetchCategories();
      return { error: null };
    } catch (err: any) {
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
    } else {
      setExpenses([]);
      setCategories(localDefaultCategories);
    }
  }, [user, fetchExpenses, fetchCategories]);

  return (
    <DataContext.Provider
      value={{
        expenses,
        categories,
        loading,
        error,
        settings,
        fetchExpenses,
        fetchCategories,
        addExpense,
        updateExpense,
        deleteExpense,
        addCategory,
        updateCategory,
        deleteCategory,
        updateSettings,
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
