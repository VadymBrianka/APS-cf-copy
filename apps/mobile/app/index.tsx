import { useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useDispatch, useSelector } from 'react-redux';
import {
  logout,
  setCredentials,
  setScope,
  useGetBatchesQuery,
  useGetDashboardKpiQuery,
  useGetFarmsQuery,
  useGetHoldingsQuery,
  useLoginMutation,
  useSyncOfflineMutationsMutation,
  type RootState,
} from '@farm/store';
import {
  STAGE_LABELS,
  formatAdgGrams,
  formatFcr,
  formatPercent,
  formatWeightKg,
  themeTokens,
} from '@farm/ui';
import { loginSchema } from '@farm/validation';

export default function HomeScreen() {
  const router = useRouter();
  const dispatch = useDispatch();
  const { isAuthenticated, user, selectedHoldingId, selectedFarmId } =
    useSelector((s: RootState) => s.auth);
  const { isOnline, mutations } = useSelector((s: RootState) => s.offlineQueue);

  const [email, setEmail] = useState('demo@agropulse.ua');
  const [password, setPassword] = useState('DemoPass123');
  const [error, setError] = useState<string | null>(null);

  const [login, { isLoading: isLoggingIn }] = useLoginMutation();
  const [syncOffline] = useSyncOfflineMutationsMutation();

  const { data: holdings } = useGetHoldingsQuery(undefined, {
    skip: !isAuthenticated,
  });
  const { data: farms } = useGetFarmsQuery(
    selectedHoldingId ? { holdingId: selectedHoldingId } : undefined,
    { skip: !isAuthenticated },
  );

  const scopeParams = {
    holdingId: selectedHoldingId ?? undefined,
    farmId: selectedFarmId ?? undefined,
  };

  const { data: kpi } = useGetDashboardKpiQuery(scopeParams, {
    skip: !isAuthenticated,
  });
  const { data: batches, refetch } = useGetBatchesQuery(scopeParams, {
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
      <SafeAreaView style={styles.safe} edges={['top', 'bottom', 'left', 'right']}>
        <View style={styles.container}>
          <Text style={styles.title}>AgroPulse Mobile</Text>
          <Text style={styles.subtitle}>
            Дорощування та відгодівля (iOS / Android)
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
          <Pressable
            style={styles.button}
            onPress={handleLogin}
            disabled={isLoggingIn}
          >
            <Text style={styles.buttonText}>
              {isLoggingIn ? 'Вхід...' : 'Увійти'}
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.container}>
        {/* Top bar */}
        <View style={styles.statusBar}>
          <View>
            <Text style={styles.brand}>AgroPulse</Text>
            <Text style={styles.statusText}>
              {isOnline ? '🟢 Онлайн' : '🟠 Офлайн'} •{' '}
              {user?.shortName || user?.fullName}
            </Text>
          </View>
          <View style={styles.topRight}>
            {mutations.length > 0 && isOnline && (
              <Pressable
                onPress={() => syncOffline({ mutations })}
                style={styles.syncBadge}
              >
                <Text style={styles.syncText}>Синхр. ({mutations.length})</Text>
              </Pressable>
            )}
            <Pressable
              onPress={() => dispatch(logout())}
              style={styles.logoutBtn}
            >
              <Text style={styles.logoutText}>Вийти</Text>
            </Pressable>
          </View>
        </View>

        {/* Holding / Farm Switcher */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.scopeScroll}
        >
          <Pressable
            style={[
              styles.scopeChip,
              !selectedHoldingId && !selectedFarmId && styles.scopeChipActive,
            ]}
            onPress={() =>
              dispatch(setScope({ holdingId: null, farmId: null }))
            }
          >
            <Text
              style={[
                styles.scopeText,
                !selectedHoldingId && !selectedFarmId && styles.scopeTextActive,
              ]}
            >
              Усі холдинги
            </Text>
          </Pressable>
          {holdings?.map((h) => (
            <Pressable
              key={h.id}
              style={[
                styles.scopeChip,
                selectedHoldingId === h.id &&
                  !selectedFarmId &&
                  styles.scopeChipActive,
              ]}
              onPress={() =>
                dispatch(setScope({ holdingId: h.id, farmId: null }))
              }
            >
              <Text
                style={[
                  styles.scopeText,
                  selectedHoldingId === h.id &&
                    !selectedFarmId &&
                    styles.scopeTextActive,
                ]}
              >
                {h.name}
              </Text>
            </Pressable>
          ))}
          {farms?.map((f) => (
            <Pressable
              key={f.id}
              style={[
                styles.scopeChip,
                selectedFarmId === f.id && styles.scopeChipActive,
              ]}
              onPress={() =>
                dispatch(
                  setScope({ holdingId: f.holdingId, farmId: f.id }),
                )
              }
            >
              <Text
                style={[
                  styles.scopeText,
                  selectedFarmId === f.id && styles.scopeTextActive,
                ]}
              >
                🏠 {f.name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* KPI strip */}
        {kpi && (
          <View style={styles.kpiRow}>
            <View style={styles.kpiBox}>
              <Text style={styles.kpiLabel}>Голів</Text>
              <Text style={styles.kpiVal}>{kpi.totalHeadcount}</Text>
            </View>
            <View style={styles.kpiBox}>
              <Text style={styles.kpiLabel}>ADG</Text>
              <Text style={styles.kpiVal}>
                {formatAdgGrams(kpi.avgAdgFinishingGrams)}
              </Text>
            </View>
            <View style={styles.kpiBox}>
              <Text style={styles.kpiLabel}>FCR</Text>
              <Text style={styles.kpiVal}>{formatFcr(kpi.avgFcrFinishing)}</Text>
            </View>
            <View style={styles.kpiBox}>
              <Text style={styles.kpiLabel}>Падіж</Text>
              <Text style={styles.kpiVal}>
                {formatPercent(kpi.overallMortalityRate)}
              </Text>
            </View>
          </View>
        )}

        {/* Quick Actions */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.actionsScroll}
        >
          <Pressable
            style={[styles.actionBtn, { backgroundColor: '#15803d' }]}
            onPress={() => router.push('/create-batch')}
          >
            <Text style={styles.actionText}>+ Партія</Text>
          </Pressable>
          <Pressable
            style={[styles.actionBtn, { backgroundColor: '#d97706' }]}
            onPress={() => router.push('/transfers')}
          >
            <Text style={styles.actionText}>🔄 Переміщення</Text>
          </Pressable>
          <Pressable
            style={[styles.actionBtn, { backgroundColor: '#0284c7' }]}
            onPress={() => router.push('/scanner')}
          >
            <Text style={styles.actionText}>📷 QR</Text>
          </Pressable>
          <Pressable
            style={[styles.actionBtn, { backgroundColor: '#334155' }]}
            onPress={() => router.push('/structure')}
          >
            <Text style={styles.actionText}>🏗 Структура</Text>
          </Pressable>
          <Pressable
            style={[styles.actionBtn, { backgroundColor: '#475569' }]}
            onPress={() => router.push('/dictionaries')}
          >
            <Text style={styles.actionText}>📚 Довідники</Text>
          </Pressable>
        </ScrollView>

        <FlatList
          data={batches ?? []}
          keyExtractor={(item) => item.id}
          onRefresh={refetch}
          refreshing={false}
          contentContainerStyle={{ paddingBottom: 24 }}
          renderItem={({ item }) => (
            <Pressable
              style={styles.card}
              onPress={() => router.push(`/batch/${item.id}`)}
            >
              <Text style={styles.cardStage}>
                {STAGE_LABELS[item.stage]} • {item.farmName ?? '—'}
              </Text>
              <Text style={styles.cardTitle}>
                {item.code} — {item.name}
              </Text>
              <Text style={styles.cardMeta}>
                {item.currentCount} гол. • {formatWeightKg(item.currentAvgWeightKg)}{' '}
                • {formatAdgGrams(item.adgGrams)}
              </Text>
            </Pressable>
          )}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: themeTokens.colors.background },
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 8 },
  brand: { fontSize: 18, fontWeight: '800', color: themeTokens.colors.primary },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: themeTokens.colors.text,
    marginTop: 12,
  },
  subtitle: {
    fontSize: 14,
    color: themeTokens.colors.textMuted,
    marginBottom: 20,
  },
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
  buttonText: { color: '#fff', fontWeight: '700' },
  statusBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  statusText: { fontSize: 12, fontWeight: '600', color: themeTokens.colors.text },
  topRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  syncBadge: {
    backgroundColor: themeTokens.colors.finishingBg,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  syncText: {
    fontSize: 11,
    fontWeight: '700',
    color: themeTokens.colors.finishing,
  },
  logoutBtn: {
    borderWidth: 1,
    borderColor: themeTokens.colors.border,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: '#fff',
  },
  logoutText: { fontSize: 11, fontWeight: '600', color: '#475569' },
  scopeScroll: { maxHeight: 38, marginBottom: 10 },
  scopeChip: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: themeTokens.colors.border,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 8,
    justifyContent: 'center',
  },
  scopeChipActive: {
    backgroundColor: themeTokens.colors.primary,
    borderColor: themeTokens.colors.primary,
  },
  scopeText: { fontSize: 12, fontWeight: '600', color: '#334155' },
  scopeTextActive: { color: '#fff' },
  kpiRow: { flexDirection: 'row', gap: 6, marginBottom: 10 },
  kpiBox: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 8,
    borderWidth: 1,
    borderColor: themeTokens.colors.border,
  },
  kpiLabel: { fontSize: 10, color: themeTokens.colors.textMuted },
  kpiVal: { fontSize: 12, fontWeight: '800', color: themeTokens.colors.text, marginTop: 2 },
  actionsScroll: { maxHeight: 40, marginBottom: 10 },
  actionBtn: {
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
    justifyContent: 'center',
  },
  actionText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: themeTokens.colors.border,
  },
  cardStage: {
    fontSize: 11,
    fontWeight: '700',
    color: themeTokens.colors.primary,
  },
  cardTitle: { fontSize: 15, fontWeight: '700', marginTop: 2 },
  cardMeta: {
    fontSize: 13,
    color: themeTokens.colors.textMuted,
    marginTop: 4,
  },
});
