import React, { ReactNode, useMemo } from "react";
import { StyleSheet, Pressable, ViewStyle, StyleProp } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  WithSpringConfig,
} from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { BorderRadius, Spacing } from "@/constants/theme";

interface ButtonProps {
  onPress?: () => void;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
}

const springConfig: WithSpringConfig = {
  damping: 15,
  mass: 0.3,
  stiffness: 150,
  overshootClamping: true,
};

const wrapperOnlyKeys = new Set([
  "margin", "marginTop", "marginBottom", "marginLeft", "marginRight", "marginHorizontal", "marginVertical",
  "alignSelf", "position", "top", "bottom", "left", "right",
]);

const sharedLayoutKeys = new Set([
  "flex", "flexGrow", "flexShrink", "flexBasis",
  "width", "height", "minWidth", "minHeight", "maxWidth", "maxHeight",
]);

export function Button({
  onPress,
  children,
  style,
  disabled = false,
}: ButtonProps) {
  const { theme } = useTheme();
  const scale = useSharedValue(1);

  const { wrapperStyle, pressableStyle } = useMemo(() => {
    const flatStyle = StyleSheet.flatten(style) || {};
    const wrapper: ViewStyle = {};
    const pressable: ViewStyle = {};
    
    Object.entries(flatStyle).forEach(([key, value]) => {
      if (wrapperOnlyKeys.has(key)) {
        (wrapper as any)[key] = value;
      } else if (sharedLayoutKeys.has(key)) {
        (wrapper as any)[key] = value;
        (pressable as any)[key] = value;
      } else {
        (pressable as any)[key] = value;
      }
    });
    
    return { wrapperStyle: wrapper, pressableStyle: pressable };
  }, [style]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    if (!disabled) {
      scale.value = withSpring(0.97, springConfig);
    }
  };

  const handlePressOut = () => {
    if (!disabled) {
      scale.value = withSpring(1, springConfig);
    }
  };

  return (
    <Animated.View style={[animatedStyle, wrapperStyle]}>
      <Pressable
        onPress={disabled ? undefined : onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled}
        style={[
          styles.button,
          {
            backgroundColor: theme.primary,
            opacity: disabled ? 0.5 : 1,
          },
          pressableStyle,
        ]}
      >
        {typeof children === "string" ? (
          <ThemedText
            type="body"
            style={[styles.buttonText, { color: "#FFFFFF" }]}
          >
            {children}
          </ThemedText>
        ) : (
          children
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: {
    height: Spacing.buttonHeight,
    borderRadius: BorderRadius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: {
    fontWeight: "600",
  },
});
