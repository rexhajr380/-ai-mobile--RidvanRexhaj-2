import React, { useState } from "react";
import { View, StyleSheet, FlatList, RefreshControl, Alert, TextInput, Pressable, Modal } from "react-native";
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
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [editCategoryName, setEditCategoryName] = useState("");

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
    setEditingCategory(category);
    setEditCategoryName(category.name);
    setEditModalVisible(true);
  };

  const handleSaveEdit = async () => {
    if (!editingCategory || !editCategoryName.trim()) return;
    
    const exists = categories.some(
      (c) => c.id !== editingCategory.id && c.name.toLowerCase() === editCategoryName.trim().toLowerCase()
    );
    
    if (exists) {
      Alert.alert("Error", "A category with this name already exists");
      return;
    }

    const { error } = await updateCategory(editingCategory.id, editCategoryName.trim());
    if (error) {
      Alert.alert("Error", error.message);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setEditModalVisible(false);
      setEditingCategory(null);
      setEditCategoryName("");
    }
  };

  const handleCancelEdit = () => {
    setEditModalVisible(false);
    setEditingCategory(null);
    setEditCategoryName("");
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

      <Modal
        visible={editModalVisible}
        transparent
        animationType="fade"
        onRequestClose={handleCancelEdit}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.backgroundDefault }]}>
            <ThemedText type="h3" style={styles.modalTitle}>
              Edit Category
            </ThemedText>
            <TextInput
              style={[
                styles.modalInput,
                {
                  backgroundColor: theme.backgroundRoot,
                  borderColor: theme.inputBorder,
                  color: theme.text,
                },
              ]}
              placeholder="Category name"
              placeholderTextColor={theme.textSecondary}
              value={editCategoryName}
              onChangeText={setEditCategoryName}
              autoCapitalize="words"
              autoFocus
            />
            <View style={styles.modalButtons}>
              <Pressable
                onPress={handleCancelEdit}
                style={[
                  styles.modalCancelButton,
                  { borderColor: theme.inputBorder },
                ]}
              >
                <ThemedText type="body">Cancel</ThemedText>
              </Pressable>
              <Pressable
                onPress={handleSaveEdit}
                disabled={!editCategoryName.trim()}
                style={[
                  styles.modalSaveButton,
                  {
                    backgroundColor: theme.primary,
                    opacity: !editCategoryName.trim() ? 0.5 : 1,
                  },
                ]}
              >
                <ThemedText type="body" style={{ color: "#FFFFFF" }}>Save</ThemedText>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: Spacing.lg,
  },
  modalContent: {
    width: "100%",
    maxWidth: 400,
    borderRadius: BorderRadius.lg,
    padding: Spacing.xl,
  },
  modalTitle: {
    marginBottom: Spacing.lg,
    textAlign: "center",
  },
  modalInput: {
    height: Spacing.inputHeight,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    fontSize: 16,
    marginBottom: Spacing.lg,
  },
  modalButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: Spacing.md,
  },
  modalCancelButton: {
    flex: 1,
    height: Spacing.inputHeight,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  modalSaveButton: {
    flex: 1,
    height: Spacing.inputHeight,
    borderRadius: BorderRadius.sm,
    justifyContent: "center",
    alignItems: "center",
  },
});
