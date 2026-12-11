'use client';

import { useEffect, useRef } from 'react';
import { Provider } from 'react-redux';
import {
  createAppStore,
  setClientPlatform,
  setCredentials,
  type AppStore,
} from '@farm/store';
import type { AuthResponse } from '@farm/types';

const AUTH_STORAGE_KEY = 'agropulse_auth_v1';

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const storeRef = useRef<AppStore | null>(null);

  if (!storeRef.current) {
    setClientPlatform('WEB');
    const apiUrl =
      process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
    storeRef.current = createAppStore({ apiBaseUrl: apiUrl });
  }

  useEffect(() => {
    const store = storeRef.current;
    if (!store) return;

    try {
      const raw = localStorage.getItem(AUTH_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AuthResponse;
        if (parsed.accessToken && parsed.user) {
          store.dispatch(setCredentials(parsed));
        }
      }
    } catch {
      // ignore invalid localStorage
    }

    const unsubscribe = store.subscribe(() => {
      const state = store.getState().auth;
      if (state.isAuthenticated && state.user && state.accessToken) {
        localStorage.setItem(
          AUTH_STORAGE_KEY,
          JSON.stringify({
            user: state.user,
            accessToken: state.accessToken,
            refreshToken: state.refreshToken,
          }),
        );
      } else {
        localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    });

    return unsubscribe;
  }, []);

  const ReduxProvider = Provider as unknown as React.ComponentType<{
    store: AppStore;
    children: React.ReactNode;
  }>;

  return <ReduxProvider store={storeRef.current}>{children}</ReduxProvider>;
}
