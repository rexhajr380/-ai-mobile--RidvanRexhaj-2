import React from "react";
import { StyleSheet, Pressable, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  WithSpringConfig,
} from "react-native-reanimated";
import { Feather } from "@expo/vector-icons";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, CategoryColors, CategoryIcons } from "@/constants/theme";

interface CategoryCardProps {
  id: string;
  name: string;
  isDefault?: boolean;
  onPress?: () => void;
  onEdit?: () => void;
}

const springConfig: WithSpringConfig = {
  damping: 15,
  mass: 0.3,
  stiffness: 150,
  overshootClamping: true,
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function CategoryCard({
  name,
  isDefault = false,
  onPress,
  onEdit,
}: CategoryCardProps) {
  const { theme } = useTheme();
  const scale = useSharedValue(1);

  const categoryColor = CategoryColors[name.toLowerCase()] || CategoryColors.other;
  const categoryIcon = CategoryIcons[name.toLowerCase()] || CategoryIcons.other;

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.98, springConfig);
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, springConfig);
  };

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        styles.card,
        { backgroundColor: theme.cardBackground },
        animatedStyle,
      ]}
    >
      <View
        style={[
          styles.iconContainer,
          { backgroundColor: categoryColor + "20" },
        ]}
      >
        <Feather
          name={categoryIcon as any}
          size={20}
          color={categoryColor}
        />
      </View>
      <View style={styles.content}>
        <ThemedText type="body" style={styles.name}>
          {name.charAt(0).toUpperCase() + name.slice(1)}
        </ThemedText>
        {isDefault ? (
          <ThemedText type="small" style={[styles.badge, { color: theme.textSecondary }]}>
            Default
          </ThemedText>
        ) : null}
      </View>
      <View style={[styles.colorIndicator, { backgroundColor: categoryColor }]} />
      {onEdit && !isDefault ? (
        <Pressable onPress={onEdit} style={styles.editButton}>
          <Feather name="edit-2" size={18} color={theme.textSecondary} />
        </Pressable>
      ) : null}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    justifyContent: "center",
    alignItems: "center",
    marginRight: Spacing.md,
  },
  content: {
    flex: 1,
  },
  name: {
    fontWeight: "500",
  },
  badge: {
    marginTop: 2,
  },
  colorIndicator: {
    width: 4,
    height: 24,
    borderRadius: 2,
    marginRight: Spacing.sm,
  },
  editButton: {
    padding: Spacing.sm,
  },
});
