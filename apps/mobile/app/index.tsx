import { useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useDispatch, useSelector } from 'react-redux';
import {
  setCredentials,
  useGetBatchesQuery,
  useLoginMutation,
  useSyncOfflineMutationsMutation,
  type RootState,
} from '@farm/store';
import { STAGE_LABELS, formatAdgGrams, formatWeightKg, themeTokens } from '@farm/ui';
import { loginSchema } from '@farm/validation';

export default function HomeScreen() {
  const router = useRouter();
  const dispatch = useDispatch();
  const { isAuthenticated, user } = useSelector((s: RootState) => s.auth);
  const { isOnline, mutations } = useSelector((s: RootState) => s.offlineQueue);

  const [email, setEmail] = useState('demo@agropulse.ua');
  const [password, setPassword] = useState('DemoPass123');
  const [error, setError] = useState<string | null>(null);

  const [login, { isLoading: isLoggingIn }] = useLoginMutation();
  const [syncOffline] = useSyncOfflineMutationsMutation();
  const { data: batches, refetch } = useGetBatchesQuery(undefined, {
    skip: !isAuthenticated,
  });

  async function handleLogin() {
    setError(null);
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.errors[0]?.message ?? 'Помилка валідації');
      return;
    }
    try {
      const res = await login(parsed.data).unwrap();
      dispatch(setCredentials(res));
    } catch {
      setError('Невірний логін або сервер недоступний');
    }
  }

  if (!isAuthenticated) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>AgroPulse Mobile</Text>
        <Text style={styles.subtitle}>
          Дорощування та відгодівля (Офлайн-режим)
        </Text>
        {error && <Text style={styles.error}>{error}</Text>}
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          placeholder="Email"
          autoCapitalize="none"
        />
        <TextInput
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          placeholder="Пароль"
          secureTextEntry
        />
        <Pressable style={styles.button} onPress={handleLogin} disabled={isLoggingIn}>
          <Text style={styles.buttonText}>
            {isLoggingIn ? 'Вхід...' : 'Увійти'}
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.statusBar}>
        <Text style={styles.statusText}>
          {isOnline ? '🟢 Онлайн' : '🟠 Офлайн-режим'} • {user?.fullName}
        </Text>
        {mutations.length > 0 && isOnline && (
          <Pressable
            onPress={() => syncOffline({ mutations })}
            style={styles.syncBadge}
          >
            <Text style={styles.syncText}>Синхр. ({mutations.length})</Text>
          </Pressable>
        )}
      </View>

      <Pressable
        style={styles.qrButton}
        onPress={() => router.push('/scanner')}
      >
        <Text style={styles.buttonText}>📷 Сканувати QR станка</Text>
      </Pressable>

      <FlatList
        data={batches ?? []}
        keyExtractor={(item) => item.id}
        onRefresh={refetch}
        refreshing={false}
        renderItem={({ item }) => (
          <Pressable
            style={styles.card}
            onPress={() => router.push(`/batch/${item.id}`)}
          >
            <Text style={styles.cardStage}>{STAGE_LABELS[item.stage]}</Text>
            <Text style={styles.cardTitle}>
              {item.code} — {item.name}
            </Text>
            <Text style={styles.cardMeta}>
              {item.currentCount} гол. • {formatWeightKg(item.currentAvgWeightKg)} •{' '}
              {formatAdgGrams(item.adgGrams)}
            </Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: themeTokens.colors.background },
  title: { fontSize: 24, fontWeight: '800', color: themeTokens.colors.text, marginTop: 40 },
  subtitle: { fontSize: 14, color: themeTokens.colors.textMuted, marginBottom: 20 },
  error: { color: themeTokens.colors.danger, marginBottom: 10 },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: themeTokens.colors.border,
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  button: {
    backgroundColor: themeTokens.colors.primary,
    borderRadius: 10,
    padding: 14,
    alignItems: 'center',
  },
  qrButton: {
    backgroundColor: '#0284c7',
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  buttonText: { color: '#fff', fontWeight: '700' },
  statusBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  statusText: { fontSize: 13, fontWeight: '600', color: themeTokens.colors.text },
  syncBadge: {
    backgroundColor: themeTokens.colors.finishingBg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  syncText: { fontSize: 12, fontWeight: '700', color: themeTokens.colors.finishing },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: themeTokens.colors.border,
  },
  cardStage: { fontSize: 11, fontWeight: '700', color: themeTokens.colors.primary },
  cardTitle: { fontSize: 15, fontWeight: '700', marginTop: 2 },
  cardMeta: { fontSize: 13, color: themeTokens.colors.textMuted, marginTop: 4 },
});
