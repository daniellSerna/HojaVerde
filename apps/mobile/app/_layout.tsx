import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { SessionProvider } from "../src/auth/SessionContext";
import { CartProvider } from "../src/cart/CartContext";
import { colors } from "../src/theme";

const splashLogo = require("../assets/hojaverde-logo.png");
void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [showStartupLoader, setShowStartupLoader] = useState(true);
  const opacity = useRef(new Animated.Value(1)).current;
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 10_000, retry: 1 },
          mutations: { retry: false },
        },
      }),
  );

  useEffect(() => {
    void SplashScreen.hideAsync();
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.35,
          duration: 600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    pulse.start();
    const timeout = setTimeout(() => setShowStartupLoader(false), 1200);

    return () => {
      clearTimeout(timeout);
      pulse.stop();
    };
  }, [opacity]);

  return (
    <SessionProvider>
      <QueryClientProvider client={queryClient}>
        <CartProvider>
          <View style={styles.appRoot}>
            <Stack
              screenOptions={{
                headerShown: false,
                animation: "fade",
                contentStyle: { backgroundColor: colors.forest },
              }}
            />
            {showStartupLoader ? (
              <View style={styles.startupSplash}>
                <Animated.Image
                  accessibilityLabel="HojaVerde cargando"
                  source={splashLogo}
                  style={[styles.startupLogo, { opacity }]}
                />
              </View>
            ) : null}
          </View>
        </CartProvider>
      </QueryClientProvider>
    </SessionProvider>
  );
}

const styles = StyleSheet.create({
  appRoot: { flex: 1 },
  startupSplash: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    backgroundColor: colors.forest,
    elevation: 10,
    justifyContent: "center",
    zIndex: 10,
  },
  startupLogo: { height: 150, width: 150 },
});
