import { combineReducers, configureStore } from '@reduxjs/toolkit';
import authReducer from './authSlice';
import offlineQueueReducer from './offlineQueueSlice';
import { farmApi, setApiBaseUrl } from './farmApi';

const rootReducer = combineReducers({
  auth: authReducer,
  offlineQueue: offlineQueueReducer,
  [farmApi.reducerPath]: farmApi.reducer,
});

export type RootState = ReturnType<typeof rootReducer>;

export interface CreateAppStoreOptions {
  apiBaseUrl?: string;
  preloadedState?: Partial<RootState>;
}

export function createAppStore(options: CreateAppStoreOptions = {}) {
  if (options.apiBaseUrl) {
    setApiBaseUrl(options.apiBaseUrl);
  }

  return configureStore({
    reducer: rootReducer,
    preloadedState: options.preloadedState,
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({
        serializableCheck: false,
      }).concat(farmApi.middleware),
  });
}

export type AppStore = ReturnType<typeof createAppStore>;
export type AppDispatch = AppStore['dispatch'];

export * from './authSlice';
export * from './offlineQueueSlice';
export * from './farmApi';
