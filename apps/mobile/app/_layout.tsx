import { useEffect, useRef } from 'react';
import { Stack } from 'expo-router';
import { Provider } from 'react-redux';
import { StripeProvider } from '@stripe/stripe-react-native';
import { createAppStore, type AppStore } from '@farm/store';
import { initOfflineSync } from '../src/services/offlineSync';
import { registerForPushNotifications } from '../src/services/notifications';

export default function RootLayout() {
  const storeRef = useRef<AppStore | null>(null);

  if (!storeRef.current) {
    const apiUrl = process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:4000';
    storeRef.current = createAppStore({ apiBaseUrl: apiUrl });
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
    <StripeProvider
      publishableKey={publishableKey}
      merchantIdentifier="merchant.ua.agropulse.mobile"
    >
      <Provider store={storeRef.current}>
        <Stack screenOptions={{ headerTintColor: '#15803d' }}>
          <Stack.Screen name="index" options={{ title: 'AgroPulse' }} />
          <Stack.Screen name="scanner" options={{ title: 'QR-сканер станка' }} />
          <Stack.Screen name="batch/[id]" options={{ title: 'Партія' }} />
        </Stack>
      </Provider>
    </StripeProvider>
  );
}
