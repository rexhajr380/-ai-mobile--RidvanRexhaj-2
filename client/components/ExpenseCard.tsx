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

interface ExpenseCardProps {
  id: string;
  amount: number;
  category: string;
  note?: string;
  date: string;
  onPress?: () => void;
}

const springConfig: WithSpringConfig = {
  damping: 15,
  mass: 0.3,
  stiffness: 150,
  overshootClamping: true,
};

export function ExpenseCard({
  amount,
  category,
  note,
  date,
  onPress,
}: ExpenseCardProps) {
  const { theme } = useTheme();
  const scale = useSharedValue(1);

  const categoryColor = CategoryColors[category.toLowerCase()] || CategoryColors.other;
  const categoryIcon = CategoryIcons[category.toLowerCase()] || CategoryIcons.other;

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.98, springConfig);
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, springConfig);
  };

  const formatDate = (dateString: string) => {
    const dateObj = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (dateObj.toDateString() === today.toDateString()) {
      return "Today";
    } else if (dateObj.toDateString() === yesterday.toDateString()) {
      return "Yesterday";
    }
    return dateObj.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  };

  return (
    <Animated.View style={animatedStyle}>
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[
          styles.card,
          { backgroundColor: theme.cardBackground },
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
          <ThemedText type="body" style={styles.category}>
            {category.charAt(0).toUpperCase() + category.slice(1)}
          </ThemedText>
          {note ? (
            <ThemedText
              type="small"
              style={[styles.note, { color: theme.textSecondary }]}
              numberOfLines={1}
            >
              {note}
            </ThemedText>
          ) : null}
        </View>
        <View style={styles.right}>
          <ThemedText type="body" style={[styles.amount, { color: theme.danger }]}>
            -${amount.toFixed(2)}
          </ThemedText>
          <ThemedText type="small" style={[styles.date, { color: theme.textSecondary }]}>
            {formatDate(date)}
          </ThemedText>
        </View>
      </Pressable>
    </Animated.View>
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
  category: {
    fontWeight: "500",
  },
  note: {
    marginTop: 2,
  },
  right: {
    alignItems: "flex-end",
  },
  amount: {
    fontWeight: "600",
  },
  date: {
    marginTop: 2,
  },
});
