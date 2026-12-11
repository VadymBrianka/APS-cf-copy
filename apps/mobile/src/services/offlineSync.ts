import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import {
  hydrateQueue,
  markMutationFailed,
  markSyncing,
  removeSyncedMutations,
  setNetworkStatus,
  type AppStore,
} from '@farm/store';
import type { OfflineMutation } from '@farm/types';

const OFFLINE_QUEUE_KEY = 'agropulse_offline_queue_v1';

export async function initOfflineSync(store: AppStore): Promise<() => void> {
  try {
    const raw = await AsyncStorage.getItem(OFFLINE_QUEUE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as OfflineMutation[];
      store.dispatch(hydrateQueue(parsed));
    }
  } catch {
    // ignore corrupted storage
  }

  const unsubStore = store.subscribe(() => {
    const mutations = store.getState().offlineQueue.mutations;
    AsyncStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(mutations)).catch(
      () => {},
    );
  });

  const unsubNet = NetInfo.addEventListener((state) => {
    const online = Boolean(state.isConnected && state.isInternetReachable !== false);
    store.dispatch(setNetworkStatus(online));
  });

  return () => {
    unsubStore();
    unsubNet();
  };
}

export async function flushOfflineQueue(
  store: AppStore,
  syncFn: (mutations: OfflineMutation[]) => Promise<{
    syncedIds: string[];
    failed: Array<{ clientMutationId: string; error: string }>;
  }>,
): Promise<void> {
  const { isOnline, mutations } = store.getState().offlineQueue;
  const pending = mutations.filter((m) => m.status === 'PENDING');
  if (!isOnline || pending.length === 0) return;

  store.dispatch(markSyncing(pending.map((m) => m.clientMutationId)));

  try {
    const res = await syncFn(pending);
    if (res.syncedIds.length > 0) {
      store.dispatch(removeSyncedMutations(res.syncedIds));
    }
    for (const f of res.failed) {
      store.dispatch(
        markMutationFailed({
          clientMutationId: f.clientMutationId,
          errorMessage: f.error,
        }),
      );
    }
  } catch (err) {
    for (const m of pending) {
      store.dispatch(
        markMutationFailed({
          clientMutationId: m.clientMutationId,
          errorMessage: err instanceof Error ? err.message : 'Network error',
        }),
      );
    }
  }
}
