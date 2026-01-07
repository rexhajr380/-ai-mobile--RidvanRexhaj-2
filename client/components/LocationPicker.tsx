import React, { useState, useEffect } from "react";
import { View, StyleSheet, Pressable, ActivityIndicator, Platform, Linking, Alert } from "react-native";
import MapView, { Marker, MapPressEvent, Region } from "react-native-maps";
import * as Location from "expo-location";
import { Feather } from "@expo/vector-icons";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";

export interface LocationData {
  latitude: number;
  longitude: number;
  locationName?: string;
}

interface LocationPickerProps {
  location: LocationData | null;
  onLocationChange: (location: LocationData | null) => void;
  compact?: boolean;
}

export function LocationPicker({ location, onLocationChange, compact = true }: LocationPickerProps) {
  const { theme } = useTheme();
  const [showMap, setShowMap] = useState(false);
  const [loading, setLoading] = useState(false);
  const [permission, requestPermission] = Location.useForegroundPermissions();
  const [region, setRegion] = useState<Region>({
    latitude: location?.latitude || 37.78825,
    longitude: location?.longitude || -122.4324,
    latitudeDelta: 0.01,
    longitudeDelta: 0.01,
  });

  useEffect(() => {
    if (location) {
      setRegion({
        latitude: location.latitude,
        longitude: location.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });
    }
  }, [location]);

  const handleGetCurrentLocation = async () => {
    if (!permission?.granted) {
      const { granted } = await requestPermission();
      if (!granted) {
        if (permission?.status === "denied" && !permission.canAskAgain && Platform.OS !== "web") {
          Alert.alert(
            "Location Permission Required",
            "Please enable location access in your device settings to use this feature.",
            [
              { text: "Cancel", style: "cancel" },
              { 
                text: "Open Settings", 
                onPress: async () => {
                  try {
                    await Linking.openSettings();
                  } catch (e) {
                  }
                } 
              },
            ]
          );
        }
        return;
      }
    }

    setLoading(true);
    try {
      const currentLocation = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const newLocation: LocationData = {
        latitude: currentLocation.coords.latitude,
        longitude: currentLocation.coords.longitude,
      };

      const [address] = await Location.reverseGeocodeAsync({
        latitude: currentLocation.coords.latitude,
        longitude: currentLocation.coords.longitude,
      });

      if (address) {
        newLocation.locationName = [
          address.name,
          address.street,
          address.city,
        ].filter(Boolean).join(", ");
      }

      onLocationChange(newLocation);
      setRegion({
        latitude: newLocation.latitude,
        longitude: newLocation.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });
    } catch (error) {
      console.error("Error getting location:", error);
      Alert.alert("Location Error", "Could not get your current location. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleMapPress = async (event: MapPressEvent) => {
    const { latitude, longitude } = event.nativeEvent.coordinate;
    
    const newLocation: LocationData = { latitude, longitude };

    try {
      const [address] = await Location.reverseGeocodeAsync({ latitude, longitude });
      if (address) {
        newLocation.locationName = [
          address.name,
          address.street,
          address.city,
        ].filter(Boolean).join(", ");
      }
    } catch (error) {
      console.error("Error reverse geocoding:", error);
    }

    onLocationChange(newLocation);
  };

  const handleClearLocation = () => {
    onLocationChange(null);
    setShowMap(false);
  };

  if (Platform.OS === "web") {
    return (
      <View style={[styles.webFallback, { backgroundColor: theme.cardBackground }]}>
        <Feather name="map-pin" size={20} color={theme.textSecondary} />
        <ThemedText type="small" style={{ color: theme.textSecondary, marginLeft: Spacing.sm }}>
          Location tracking is available in the Expo Go app
        </ThemedText>
      </View>
    );
  }

  if (compact && !showMap) {
    return (
      <View style={styles.compactContainer}>
        <Pressable
          onPress={() => setShowMap(true)}
          style={[styles.compactButton, { backgroundColor: theme.primary + "15", borderColor: theme.primary + "40" }]}
        >
          <Feather name="map-pin" size={18} color={theme.primary} />
          <ThemedText type="small" style={[styles.compactText, { color: theme.primary }]}>
            {location ? location.locationName || "Location set" : "Add Location"}
          </ThemedText>
        </Pressable>
        {location ? (
          <Pressable onPress={handleClearLocation} style={styles.clearButton}>
            <Feather name="x" size={18} color={theme.danger} />
          </Pressable>
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <ThemedText type="small" style={[styles.label, { color: theme.textSecondary }]}>
          LOCATION
        </ThemedText>
        <Pressable onPress={() => setShowMap(false)} hitSlop={8}>
          <Feather name="x" size={18} color={theme.textSecondary} />
        </Pressable>
      </View>

      <View style={[styles.mapContainer, { borderColor: theme.inputBorder }]}>
        <MapView
          style={styles.map}
          region={region}
          onRegionChangeComplete={setRegion}
          onPress={handleMapPress}
          showsUserLocation
          showsMyLocationButton={false}
        >
          {location ? (
            <Marker
              coordinate={{ latitude: location.latitude, longitude: location.longitude }}
              title={location.locationName || "Expense Location"}
            />
          ) : null}
        </MapView>
      </View>

      <View style={styles.actions}>
        <Pressable
          onPress={handleGetCurrentLocation}
          disabled={loading}
          style={[styles.actionButton, { backgroundColor: theme.primary }]}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : (
            <>
              <Feather name="crosshair" size={16} color="#FFF" />
              <ThemedText type="small" style={styles.actionText}>
                Use Current Location
              </ThemedText>
            </>
          )}
        </Pressable>

        {location ? (
          <Pressable
            onPress={handleClearLocation}
            style={[styles.actionButton, { backgroundColor: theme.danger }]}
          >
            <Feather name="trash-2" size={16} color="#FFF" />
            <ThemedText type="small" style={styles.actionText}>
              Clear
            </ThemedText>
          </Pressable>
        ) : null}
      </View>

      {location?.locationName ? (
        <View style={[styles.locationInfo, { backgroundColor: theme.cardBackground }]}>
          <Feather name="map-pin" size={16} color={theme.primary} />
          <ThemedText type="small" style={[styles.locationText, { color: theme.text }]} numberOfLines={2}>
            {location.locationName}
          </ThemedText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.md,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  label: {
    fontWeight: "600",
    letterSpacing: 1,
  },
  mapContainer: {
    height: 200,
    borderRadius: BorderRadius.md,
    overflow: "hidden",
    borderWidth: 1,
  },
  map: {
    flex: 1,
  },
  actions: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.full,
    flex: 1,
  },
  actionText: {
    color: "#FFF",
    fontWeight: "600",
    marginLeft: Spacing.xs,
  },
  locationInfo: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.sm,
    borderRadius: BorderRadius.sm,
    marginTop: Spacing.sm,
  },
  locationText: {
    flex: 1,
    marginLeft: Spacing.sm,
  },
  compactContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  compactButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    flex: 1,
  },
  compactText: {
    marginLeft: Spacing.xs,
    fontWeight: "500",
    flex: 1,
  },
  clearButton: {
    padding: Spacing.sm,
  },
  webFallback: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
  },
});
