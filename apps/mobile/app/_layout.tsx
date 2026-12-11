import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { Stack } from 'expo-router';
import Constants from 'expo-constants';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';
import { StripeProvider } from '@stripe/stripe-react-native';
import { createAppStore, setClientPlatform, type AppStore } from '@farm/store';
import { initOfflineSync } from '../src/services/offlineSync';
import { registerForPushNotifications } from '../src/services/notifications';

function resolveApiUrl(): string {
  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const host = hostUri.split(':')[0];
    if (host) {
      return `http://${host}:4000`;
    }
  }
  return process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:4000';
}

export default function RootLayout() {
  const storeRef = useRef<AppStore | null>(null);

  if (!storeRef.current) {
    setClientPlatform(Platform.OS === 'ios' ? 'IOS' : 'ANDROID');
    storeRef.current = createAppStore({ apiBaseUrl: resolveApiUrl() });
  }

  useEffect(() => {
    const store = storeRef.current;
    if (!store) return;

    let cleanup: (() => void) | undefined;
    initOfflineSync(store).then((fn) => {
      cleanup = fn;
    });
    registerForPushNotifications().catch(() => {});

    return () => {
      cleanup?.();
    };
  }, []);

  const publishableKey =
    process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY || 'pk_test_placeholder';

  return (
    <SafeAreaProvider>
      <StripeProvider
        publishableKey={publishableKey}
        merchantIdentifier="merchant.ua.agropulse.mobile"
      >
        <Provider store={storeRef.current}>
          <Stack
            screenOptions={{
              headerTintColor: '#15803d',
              headerStyle: { backgroundColor: '#ffffff' },
            }}
          >
            <Stack.Screen
              name="index"
              options={{ headerShown: false }}
            />
            <Stack.Screen name="scanner" options={{ title: 'QR-сканер станка' }} />
            <Stack.Screen name="batch/[id]" options={{ title: 'Картка партії' }} />
            <Stack.Screen name="create-batch" options={{ title: 'Нова партія' }} />
            <Stack.Screen name="transfers" options={{ title: 'Міжфермові переміщення' }} />
            <Stack.Screen name="dictionaries" options={{ title: 'Довідники' }} />
            <Stack.Screen name="structure" options={{ title: 'Структура ферми' }} />
          </Stack>
        </Provider>
      </StripeProvider>
    </SafeAreaProvider>
  );
}
