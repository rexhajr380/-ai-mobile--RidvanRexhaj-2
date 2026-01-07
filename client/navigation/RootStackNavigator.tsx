import React, { lazy, Suspense } from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import MainTabNavigator from "@/navigation/MainTabNavigator";
import AuthScreen from "@/screens/AuthScreen";
import AddExpenseScreen from "@/screens/AddExpenseScreen";
import RecurringExpensesScreen from "@/screens/RecurringExpensesScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";
import { useAuth } from "@/context/AuthContext";
import { View, ActivityIndicator, StyleSheet, Platform } from "react-native";
import { useTheme } from "@/hooks/useTheme";

const ExpenseMapScreen = Platform.OS !== "web" ? lazy(() => import("@/screens/ExpenseMapScreen")) : () => null;

export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
  AddExpense: { expenseId?: string } | undefined;
  ExpenseMap: undefined;
  RecurringExpenses: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootStackNavigator() {
  const screenOptions = useScreenOptions();
  const { session, loading } = useAuth();
  const { theme } = useTheme();

  if (loading) {
    return (
      <View
        style={[
          styles.loadingContainer,
          { backgroundColor: theme.backgroundRoot },
        ]}
      >
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      {session ? (
        <>
          <Stack.Screen
            name="Main"
            component={MainTabNavigator}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="AddExpense"
            component={AddExpenseScreen}
            options={{
              presentation: "modal",
              headerTitle: "Add Expense",
              headerTransparent: false,
            }}
          />
          <Stack.Screen
            name="RecurringExpenses"
            component={RecurringExpensesScreen}
            options={{
              headerTitle: "Recurring Expenses",
              headerTransparent: false,
            }}
          />
          {Platform.OS !== "web" ? (
            <Stack.Screen
              name="ExpenseMap"
              component={ExpenseMapScreen}
              options={{
                headerTitle: "Expense Locations",
                headerTransparent: false,
              }}
            />
          ) : null}
        </>
      ) : (
        <Stack.Screen
          name="Auth"
          component={AuthScreen}
          options={{ headerShown: false }}
        />
      )}
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
});
