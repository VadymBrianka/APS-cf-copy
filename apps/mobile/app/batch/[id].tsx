import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useDispatch, useSelector } from 'react-redux';
import {
  enqueueMutation,
  useDeleteFeedMutation,
  useDeleteMortalityMutation,
  useDeleteSaleMutation,
  useDeleteWeightMutation,
  useGetBatchDetailQuery,
  useRecordFeedMutation,
  useRecordMortalityMutation,
  useRecordSaleMutation,
  useRecordWeightMutation,
  type RootState,
} from '@farm/store';
import { formatWeightKg } from '@farm/ui';
import { getCurrentGeoLocation } from '../../src/services/location';

type MobileTab = 'weight' | 'feed' | 'mortality' | 'sale';

export default function BatchMobileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const dispatch = useDispatch();
  const isOnline = useSelector((s: RootState) => s.offlineQueue.isOnline);
  const { data: batch } = useGetBatchDetailQuery(id);

  const [recordWeight] = useRecordWeightMutation();
  const [deleteWeight] = useDeleteWeightMutation();
  const [recordFeed] = useRecordFeedMutation();
  const [deleteFeed] = useDeleteFeedMutation();
  const [recordMortality] = useRecordMortalityMutation();
  const [deleteMortality] = useDeleteMortalityMutation();
  const [recordSale] = useRecordSaleMutation();
  const [deleteSale] = useDeleteSaleMutation();

  const [tab, setTab] = useState<MobileTab>('weight');
  const [sampleCount, setSampleCount] = useState('30');
  const [avgWeightKg, setAvgWeightKg] = useState('');
  const [feedType, setFeedType] = useState('Фінішер КК-58');
  const [feedQty, setFeedQty] = useState('');
  const [mortCount, setMortCount] = useState('1');
  const [saleCount, setSaleCount] = useState('10');
  const [saleTotalKg, setSaleTotalKg] = useState('1100');
  const [message, setMessage] = useState<string | null>(null);

  async function handleSaveWeight() {
    const weight = Number(avgWeightKg);
    const cnt = Number(sampleCount) || 30;
    if (!weight || weight <= 0) return;

    const location = await getCurrentGeoLocation();
    if (isOnline) {
      await recordWeight({
        batchId: id,
        data: { sampleCount: cnt, avgWeightKg: weight, location },
      }).unwrap();
      setMessage('Зважування збережено на сервер!');
    } else {
      dispatch(
        enqueueMutation({
          clientMutationId: `mut-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          type: 'RECORD_WEIGHT',
          batchId: id,
          payload: { sampleCount: cnt, avgWeightKg: weight, location },
          createdAt: new Date().toISOString(),
          status: 'PENDING',
        }),
      );
      setMessage('Офлайн: збережено в чергу синхронізації.');
    }
    setAvgWeightKg('');
  }

  async function handleSaveFeed() {
    const qty = Number(feedQty);
    if (!qty || qty <= 0) return;
    const location = await getCurrentGeoLocation();
    if (isOnline) {
      await recordFeed({
        batchId: id,
        data: { feedType, quantityKg: qty, location },
      }).unwrap();
      setMessage('Витрату корму збережено!');
    } else {
      dispatch(
        enqueueMutation({
          clientMutationId: `mut-${Date.now()}`,
          type: 'RECORD_FEED',
          batchId: id,
          payload: { feedType, quantityKg: qty, location },
          createdAt: new Date().toISOString(),
          status: 'PENDING',
        }),
      );
      setMessage('Офлайн: корм додано до черги.');
    }
    setFeedQty('');
  }

  async function handleSaveMortality() {
    const cnt = Number(mortCount);
    if (!cnt || cnt <= 0) return;
    const location = await getCurrentGeoLocation();
    if (isOnline) {
      await recordMortality({
        batchId: id,
        data: { count: cnt, reason: 'DISEASE', location },
      }).unwrap();
      setMessage('Падіж зафіксовано!');
    } else {
      dispatch(
        enqueueMutation({
          clientMutationId: `mut-${Date.now()}`,
          type: 'RECORD_MORTALITY',
          batchId: id,
          payload: { count: cnt, reason: 'DISEASE', location },
          createdAt: new Date().toISOString(),
          status: 'PENDING',
        }),
      );
      setMessage('Офлайн: падіж додано до черги.');
    }
  }

  async function handleSaveSale() {
    const cnt = Number(saleCount);
    const kg = Number(saleTotalKg);
    if (!cnt || !kg) return;
    await recordSale({
      batchId: id,
      data: {
        count: cnt,
        totalWeightKg: kg,
        avgWeightKg: Number((kg / cnt).toFixed(2)),
      },
    }).unwrap();
    setMessage('Продаж зареєстровано!');
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>{batch?.name ?? 'Партія'}</Text>
      {batch && (
        <Text style={styles.meta}>
          Поголівʼя: {batch.currentCount} • Вага:{' '}
          {formatWeightKg(batch.currentAvgWeightKg)} • ADG: {batch.adgGrams} г
        </Text>
      )}
      {message && <Text style={styles.msg}>{message}</Text>}

      <View style={styles.tabs}>
        {(
          [
            ['weight', 'Вага'],
            ['feed', 'Корм'],
            ['mortality', 'Смерть'],
            ['sale', 'Продаж'],
          ] as Array<[MobileTab, string]>
        ).map(([k, label]) => (
          <Pressable
            key={k}
            onPress={() => setTab(k)}
            style={[styles.tab, tab === k && styles.tabActive]}
          >
            <Text style={[styles.tabText, tab === k && styles.tabTextActive]}>
              {label}
            </Text>
          </Pressable>
        ))}
      </View>

      {tab === 'weight' && (
        <View>
          <TextInput
            style={styles.input}
            value={sampleCount}
            onChangeText={setSampleCount}
            keyboardType="number-pad"
            placeholder="Кількість у групі"
          />
          <TextInput
            style={styles.input}
            value={avgWeightKg}
            onChangeText={setAvgWeightKg}
            keyboardType="decimal-pad"
            placeholder="Середня вага 1 гол. (кг)"
          />
          <Pressable style={styles.btn} onPress={handleSaveWeight}>
            <Text style={styles.btnText}>Зберегти зважування (+GPS)</Text>
          </Pressable>
          {batch?.weights.map((w) => (
            <View key={w.id} style={styles.row}>
              <Text style={styles.rowText}>
                {w.sampleCount} гол. • {w.avgWeightKg} кг [{w.createdPlatform}]
              </Text>
              <Pressable onPress={() => deleteWeight({ id: w.id, batchId: id })}>
                <Text style={styles.del}>Видалити</Text>
              </Pressable>
            </View>
          ))}
        </View>
      )}

      {tab === 'feed' && (
        <View>
          <TextInput
            style={styles.input}
            value={feedType}
            onChangeText={setFeedType}
            placeholder="Рецепт корму"
          />
          <TextInput
            style={styles.input}
            value={feedQty}
            onChangeText={setFeedQty}
            keyboardType="decimal-pad"
            placeholder="Кількість (кг)"
          />
          <Pressable style={styles.btn} onPress={handleSaveFeed}>
            <Text style={styles.btnText}>Додати корм (+GPS)</Text>
          </Pressable>
          {batch?.feeds.map((f) => (
            <View key={f.id} style={styles.row}>
              <Text style={styles.rowText}>
                {f.feedType}: {f.quantityKg} кг [{f.createdPlatform}]
              </Text>
              <Pressable onPress={() => deleteFeed({ id: f.id, batchId: id })}>
                <Text style={styles.del}>Видалити</Text>
              </Pressable>
            </View>
          ))}
        </View>
      )}

      {tab === 'mortality' && (
        <View>
          <TextInput
            style={styles.input}
            value={mortCount}
            onChangeText={setMortCount}
            keyboardType="number-pad"
            placeholder="Кількість голів"
          />
          <Pressable
            style={[styles.btn, { backgroundColor: '#dc2626' }]}
            onPress={handleSaveMortality}
          >
            <Text style={styles.btnText}>Зафіксувати падіж (+GPS)</Text>
          </Pressable>
          {batch?.mortalities.map((m) => (
            <View key={m.id} style={styles.row}>
              <Text style={styles.rowText}>
                -{m.count} гол. ({m.mortalityTypeName ?? m.reason}) [
                {m.createdPlatform}]
              </Text>
              <Pressable
                onPress={() => deleteMortality({ id: m.id, batchId: id })}
              >
                <Text style={styles.del}>Видалити</Text>
              </Pressable>
            </View>
          ))}
        </View>
      )}

      {tab === 'sale' && (
        <View>
          <TextInput
            style={styles.input}
            value={saleCount}
            onChangeText={setSaleCount}
            keyboardType="number-pad"
            placeholder="Кількість голів"
          />
          <TextInput
            style={styles.input}
            value={saleTotalKg}
            onChangeText={setSaleTotalKg}
            keyboardType="decimal-pad"
            placeholder="Загальна вага (кг)"
          />
          <Pressable style={styles.btn} onPress={handleSaveSale}>
            <Text style={styles.btnText}>Зареєструвати продаж</Text>
          </Pressable>
          {batch?.sales.map((s) => (
            <View key={s.id} style={styles.row}>
              <Text style={styles.rowText}>
                -{s.count} гол. • {s.totalWeightKg} кг [{s.createdPlatform}]
              </Text>
              <Pressable onPress={() => deleteSale({ id: s.id, batchId: id })}>
                <Text style={styles.del}>Видалити</Text>
              </Pressable>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#f8fafc' },
  title: { fontSize: 20, fontWeight: '800', color: '#0f172a' },
  meta: { fontSize: 14, color: '#64748b', marginVertical: 8 },
  msg: { color: '#15803d', fontWeight: '600', marginBottom: 10 },
  tabs: { flexDirection: 'row', gap: 6, marginBottom: 12 },
  tab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#e2e8f0',
    alignItems: 'center',
  },
  tabActive: { backgroundColor: '#15803d' },
  tabText: { fontSize: 12, fontWeight: '700', color: '#334155' },
  tabTextActive: { color: '#fff' },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  btn: {
    backgroundColor: '#15803d',
    borderRadius: 10,
    padding: 14,
    alignItems: 'center',
    marginBottom: 14,
  },
  btnText: { color: '#fff', fontWeight: '700' },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  rowText: { fontSize: 13, color: '#0f172a' },
  del: { fontSize: 12, color: '#dc2626', fontWeight: '700' },
});
