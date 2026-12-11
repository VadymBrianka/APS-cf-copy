import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { OfflineMutation } from '@farm/types';

export interface OfflineQueueState {
  isOnline: boolean;
  mutations: OfflineMutation[];
  lastSyncedAt: string | null;
}

const initialState: OfflineQueueState = {
  isOnline: true,
  mutations: [],
  lastSyncedAt: null,
};

export const offlineQueueSlice = createSlice({
  name: 'offlineQueue',
  initialState,
  reducers: {
    setNetworkStatus: (state, action: PayloadAction<boolean>) => {
      state.isOnline = action.payload;
    },
    enqueueMutation: (state, action: PayloadAction<OfflineMutation>) => {
      state.mutations.push(action.payload);
    },
    markSyncing: (state, action: PayloadAction<string[]>) => {
      const ids = new Set(action.payload);
      for (const m of state.mutations) {
        if (ids.has(m.clientMutationId)) {
          m.status = 'SYNCING';
        }
      }
    },
    removeSyncedMutations: (state, action: PayloadAction<string[]>) => {
      const synced = new Set(action.payload);
      state.mutations = state.mutations.filter(
        (m) => !synced.has(m.clientMutationId),
      );
      state.lastSyncedAt = new Date().toISOString();
    },
    markMutationFailed: (
      state,
      action: PayloadAction<{ clientMutationId: string; errorMessage: string }>,
    ) => {
      const target = state.mutations.find(
        (m) => m.clientMutationId === action.payload.clientMutationId,
      );
      if (target) {
        target.status = 'FAILED';
        target.errorMessage = action.payload.errorMessage;
      }
    },
    hydrateQueue: (state, action: PayloadAction<OfflineMutation[]>) => {
      state.mutations = action.payload;
    },
  },
});

export const {
  setNetworkStatus,
  enqueueMutation,
  markSyncing,
  removeSyncedMutations,
  markMutationFailed,
  hydrateQueue,
} = offlineQueueSlice.actions;

export default offlineQueueSlice.reducer;
