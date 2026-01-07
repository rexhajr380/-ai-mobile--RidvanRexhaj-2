import React, { useMemo, useRef, useEffect } from "react";
import { View, StyleSheet, Pressable, Platform, Dimensions } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import MapView, { Marker, PROVIDER_DEFAULT } from "react-native-maps";
import Animated, { FadeInDown } from "react-native-reanimated";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { useData } from "@/context/DataContext";
import { Spacing, BorderRadius, CategoryColors, CategoryIcons } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

export default function ExpenseMapScreen() {
  const { theme, isDark } = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const insets = useSafeAreaInsets();
  const { expenses, settings } = useData();
  const mapRef = useRef<MapView>(null);

  const expensesWithLocation = useMemo(() => {
    return expenses.filter((e) => e.latitude && e.longitude);
  }, [expenses]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: settings.currency,
      minimumFractionDigits: 0,
    }).format(value);
  };

  const initialRegion = useMemo(() => {
    if (expensesWithLocation.length === 0) {
      return {
        latitude: 37.7749,
        longitude: -122.4194,
        latitudeDelta: 0.1,
        longitudeDelta: 0.1,
      };
    }

    const lats = expensesWithLocation.map((e) => e.latitude!);
    const lngs = expensesWithLocation.map((e) => e.longitude!);
    
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    
    const centerLat = (minLat + maxLat) / 2;
    const centerLng = (minLng + maxLng) / 2;
    const latDelta = Math.max(0.02, (maxLat - minLat) * 1.5);
    const lngDelta = Math.max(0.02, (maxLng - minLng) * 1.5);

    return {
      latitude: centerLat,
      longitude: centerLng,
      latitudeDelta: latDelta,
      longitudeDelta: lngDelta,
    };
  }, [expensesWithLocation]);

  useEffect(() => {
    navigation.setOptions({
      headerTitle: "Expense Locations",
      headerTransparent: false,
    });
  }, [navigation]);

  const handleMarkerPress = (expenseId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate("AddExpense", { expenseId });
  };

  const handleFitAll = () => {
    if (expensesWithLocation.length === 0) return;
    
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    const coordinates = expensesWithLocation.map((e) => ({
      latitude: e.latitude!,
      longitude: e.longitude!,
    }));
    
    mapRef.current?.fitToCoordinates(coordinates, {
      edgePadding: { top: 100, right: 50, bottom: 100, left: 50 },
      animated: true,
    });
  };

  if (Platform.OS === "web") {
    return (
      <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
        <View style={styles.webPlaceholder}>
          <Feather name="map-pin" size={48} color={theme.textSecondary} />
          <ThemedText type="h4" style={{ color: theme.text, marginTop: Spacing.lg }}>
            Map View
          </ThemedText>
          <ThemedText type="body" style={{ color: theme.textSecondary, textAlign: "center", marginTop: Spacing.sm }}>
            Map view is available in the Expo Go app on your mobile device.
          </ThemedText>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_DEFAULT}
        initialRegion={initialRegion}
        userInterfaceStyle={isDark ? "dark" : "light"}
        showsUserLocation
        showsMyLocationButton={false}
      >
        {expensesWithLocation.map((expense) => {
          const catName = expense.category.toLowerCase();
          const color = CategoryColors[catName] || CategoryColors.other;
          
          return (
            <Marker
              key={expense.id}
              coordinate={{
                latitude: expense.latitude!,
                longitude: expense.longitude!,
              }}
              title={formatCurrency(expense.amount)}
              description={expense.location_name || expense.note || expense.category}
              onCalloutPress={() => handleMarkerPress(expense.id)}
              pinColor={color}
            />
          );
        })}
      </MapView>

      <Animated.View 
        entering={FadeInDown.duration(300)}
        style={[
          styles.infoCard, 
          { 
            backgroundColor: theme.cardBackground,
            bottom: insets.bottom + Spacing.lg,
          }
        ]}
      >
        <View style={styles.infoRow}>
          <View style={[styles.iconContainer, { backgroundColor: theme.primary + "15" }]}>
            <Feather name="map-pin" size={20} color={theme.primary} />
          </View>
          <View style={styles.infoText}>
            <ThemedText type="h4">
              {expensesWithLocation.length} Location{expensesWithLocation.length !== 1 ? "s" : ""}
            </ThemedText>
            <ThemedText type="caption" style={{ color: theme.textSecondary }}>
              {expensesWithLocation.length > 0 
                ? "Tap a pin to view expense details" 
                : "Add locations when creating expenses"}
            </ThemedText>
          </View>
        </View>
        
        {expensesWithLocation.length > 1 ? (
          <Pressable
            onPress={handleFitAll}
            style={[styles.fitButton, { backgroundColor: theme.primary }]}
          >
            <Feather name="maximize-2" size={16} color="#FFFFFF" />
            <ThemedText type="small" style={{ color: "#FFFFFF", marginLeft: 6 }}>
              Fit All
            </ThemedText>
          </Pressable>
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
  },
  webPlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.xl,
  },
  infoCard: {
    position: "absolute",
    left: Spacing.lg,
    right: Spacing.lg,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    marginRight: Spacing.md,
  },
  infoText: {
    flex: 1,
  },
  fitButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    marginLeft: Spacing.sm,
  },
});
