import { Geist_500Medium } from "@expo-google-fonts/geist";
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from "@expo-google-fonts/inter";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";

import { HelpButton } from "@/presentation/components/HelpButton";
import { SyntheticBanner } from "@/presentation/components/SyntheticBanner";
import { AppProvider } from "@/presentation/composition/AppProvider";
import { useReducedMotion, useTheme } from "@/presentation/theme/theme";

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  const theme = useTheme();
  const reducedMotion = useReducedMotion();
  const [fontsLoaded, fontError] = useFonts({
    Geist_500Medium,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError !== null) {
      void SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && fontError === null) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <StatusBar style={theme.isDark ? "light" : "dark"} />
      <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
        <SafeAreaView edges={["top"]} style={{ backgroundColor: theme.colors.background }}>
          <SyntheticBanner />
        </SafeAreaView>
        <AppProvider>
          <View style={{ flex: 1 }}>
            <Stack
              screenOptions={{
                headerShown: false,
                animation: reducedMotion ? "none" : "fade",
                contentStyle: { backgroundColor: theme.colors.background },
              }}
            />
            <HelpButton />
          </View>
        </AppProvider>
      </View>
    </SafeAreaProvider>
  );
}
