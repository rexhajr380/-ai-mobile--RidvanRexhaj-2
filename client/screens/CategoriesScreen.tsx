import React, { useState } from "react";
import { View, StyleSheet, FlatList, RefreshControl, Alert, TextInput, Pressable } from "react-native";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { ThemedText } from "@/components/ThemedText";
import { CategoryCard } from "@/components/CategoryCard";
import { useTheme } from "@/hooks/useTheme";
import { useData, Category } from "@/context/DataContext";
import { Spacing, BorderRadius } from "@/constants/theme";

export default function CategoriesScreen() {
  const { theme } = useTheme();
  const tabBarHeight = useBottomTabBarHeight();
  const { categories, loading, fetchCategories, addCategory, updateCategory, deleteCategory } = useData();
  
  const [newCategoryName, setNewCategoryName] = useState("");
  const [isAdding, setIsAdding] = useState(false);

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    const exists = categories.some(
      (c) => c.name.toLowerCase() === newCategoryName.trim().toLowerCase()
    );
    
    if (exists) {
      Alert.alert("Error", "A category with this name already exists");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    setIsAdding(true);
    const { error } = await addCategory(newCategoryName.trim());
    setIsAdding(false);

    if (error) {
      Alert.alert("Error", error.message);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setNewCategoryName("");
    }
  };

  const handleEditCategory = (category: Category) => {
    if (category.is_default) return;

    Alert.prompt(
      "Edit Category",
      "Enter a new name for this category",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Save",
          onPress: async (newName: string | undefined) => {
            if (!newName?.trim()) return;
            
            const exists = categories.some(
              (c) => c.id !== category.id && c.name.toLowerCase() === newName.trim().toLowerCase()
            );
            
            if (exists) {
              Alert.alert("Error", "A category with this name already exists");
              return;
            }

            const { error } = await updateCategory(category.id, newName.trim());
            if (error) {
              Alert.alert("Error", error.message);
            } else {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            }
          },
        },
      ],
      "plain-text",
      category.name
    );
  };

  const handleDeleteCategory = (category: Category) => {
    if (category.is_default) return;

    Alert.alert(
      "Delete Category",
      `Are you sure you want to delete "${category.name}"? Expenses using this category won't be deleted.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            const { error } = await deleteCategory(category.id);
            if (error) {
              Alert.alert("Error", error.message);
            } else {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            }
          },
        },
      ]
    );
  };

  const renderCategory = ({ item }: { item: Category }) => (
    <CategoryCard
      id={item.id}
      name={item.name}
      isDefault={item.is_default}
      onPress={() => !item.is_default && handleDeleteCategory(item)}
      onEdit={() => handleEditCategory(item)}
    />
  );

  const renderHeader = () => (
    <View style={styles.headerContainer}>
      <ThemedText type="body" style={[styles.description, { color: theme.textSecondary }]}>
        Organize your expenses with categories. Default categories cannot be deleted.
      </ThemedText>
      
      <View style={styles.addContainer}>
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: theme.backgroundDefault,
              borderColor: theme.inputBorder,
              color: theme.text,
            },
          ]}
          placeholder="New category name"
          placeholderTextColor={theme.textSecondary}
          value={newCategoryName}
          onChangeText={setNewCategoryName}
          autoCapitalize="words"
          returnKeyType="done"
          onSubmitEditing={handleAddCategory}
        />
        <Pressable
          onPress={handleAddCategory}
          disabled={isAdding || !newCategoryName.trim()}
          style={[
            styles.addButton,
            {
              backgroundColor: theme.primary,
              opacity: isAdding || !newCategoryName.trim() ? 0.5 : 1,
            },
          ]}
        >
          <Feather name="plus" size={20} color="#FFFFFF" />
        </Pressable>
      </View>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
      <FlatList
        data={categories}
        keyExtractor={(item) => item.id}
        renderItem={renderCategory}
        ListHeaderComponent={renderHeader}
        contentContainerStyle={{
          paddingTop: Spacing.lg,
          paddingBottom: tabBarHeight + Spacing.xl,
          paddingHorizontal: Spacing.lg,
        }}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={fetchCategories} />
        }
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerContainer: {
    marginBottom: Spacing.lg,
  },
  description: {
    marginBottom: Spacing.lg,
  },
  addContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  input: {
    flex: 1,
    height: Spacing.inputHeight,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    fontSize: 16,
    marginRight: Spacing.sm,
  },
  addButton: {
    width: Spacing.inputHeight,
    height: Spacing.inputHeight,
    borderRadius: BorderRadius.sm,
    justifyContent: "center",
    alignItems: "center",
  },
});
