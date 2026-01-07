import React from "react";
import { StyleSheet, Pressable, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { ThemedText } from "@/components/ThemedText";
import { Spacing, BorderRadius, CategoryColors, CategoryIcons } from "@/constants/theme";

interface CategoryChipProps {
  category: string;
  selected?: boolean;
  onPress?: () => void;
}

export function CategoryChip({
  category,
  selected = false,
  onPress,
}: CategoryChipProps) {
  const categoryColor = CategoryColors[category.toLowerCase()] || CategoryColors.other;
  const categoryIcon = CategoryIcons[category.toLowerCase()] || CategoryIcons.other;

  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        {
          backgroundColor: selected ? categoryColor : categoryColor + "15",
          borderColor: categoryColor,
          borderWidth: selected ? 0 : 1,
        },
      ]}
    >
      <Feather
        name={categoryIcon as any}
        size={14}
        color={selected ? "#FFFFFF" : categoryColor}
      />
      <ThemedText
        type="small"
        style={[
          styles.label,
          { color: selected ? "#FFFFFF" : categoryColor },
        ]}
      >
        {category.charAt(0).toUpperCase() + category.slice(1)}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    marginRight: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  label: {
    marginLeft: Spacing.xs,
    fontWeight: "500",
  },
});
