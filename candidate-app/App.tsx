/**
 * App — the application entry point.
 *
 * Expo loads `node_modules/expo/AppEntry.js`, which imports the default export
 * of this module and registers it as the root component. This file wires the
 * app together so it boots on a clean checkout:
 *
 *   - It mounts the shared providers (SafeAreaProvider) the navigation tree and
 *     screens rely on.
 *   - On launch it calls the Auth_Store's `hydrate()` once to restore a
 *     persisted session from secure storage. While that resolves the store
 *     status stays `unknown`, so {@link RootNavigator} shows its neutral
 *     splash; once hydration finishes the navigator swaps to the auth stack or
 *     the app tabs based on the resolved status.
 *
 * Hydration is fire-and-forget: `hydrate()` itself flips the store from
 * `unknown` to `authenticated`/`unauthenticated`, which re-renders the
 * navigator, so we do not need to await it here.
 */

import React, { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';

import { useAuthStore } from '@/store/authStore';
import RootNavigator from '@/navigation/RootNavigator';
import { initGlobalFonts } from '@/theme/fonts';

// Initialize global font overrides
initGlobalFonts();

export default function App(): React.ReactElement {
  const [fontsLoaded] = useFonts({
    'Estedad-Thin': require('./src/assets/font/Estedad-Thin.ttf'),
    'Estedad-ExtraLight': require('./src/assets/font/Estedad-ExtraLight.ttf'),
    'Estedad-Light': require('./src/assets/font/Estedad-Light.ttf'),
    'Estedad-Regular': require('./src/assets/font/Estedad-Regular.ttf'),
    'Estedad-Medium': require('./src/assets/font/Estedad-Medium.ttf'),
    'Estedad-SemiBold': require('./src/assets/font/Estedad-SemiBold.ttf'),
    'Estedad-Bold': require('./src/assets/font/Estedad-Bold.ttf'),
    'Estedad-ExtraBold': require('./src/assets/font/Estedad-ExtraBold.ttf'),
    'Estedad-Black': require('./src/assets/font/Estedad-Black.ttf'),
  });

  const authStatus = useAuthStore((s) => s.status);

  useEffect(() => {
    // Restore a persisted session once on launch. Reading the action off
    // `getState()` keeps this effect's dependency list empty so it runs a
    // single time for the lifetime of the app.
    void useAuthStore.getState().hydrate();
  }, []);

  // Show a neutral splash screen until both the fonts are loaded and the auth store has hydrated
  if (!fontsLoaded || authStatus === 'unknown') {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F7F7F8' }} testID="root-splash">
        <ActivityIndicator size="large" color="#FF7A00" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="auto" />
      <RootNavigator />
    </SafeAreaProvider>
  );
}
