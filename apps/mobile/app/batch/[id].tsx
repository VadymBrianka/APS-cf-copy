import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';
import { useDispatch, useSelector } from 'react-redux';
import {
  enqueueMutation,
  useChangeBatchStageMutation,
  useCreateBatchMovementMutation,
  useDeleteBatchMovementMutation,
  useDeleteFeedMutation,
  useDeleteMortalityMutation,
  useDeleteSaleMutation,
  useDeleteWeightMutation,
  useGetBatchDetailQuery,
  useGetBatchesQuery,
  useGetDictionariesQuery,
  useRecordFeedMutation,
  useRecordMortalityMutation,
  useRecordSaleMutation,
  useRecordWeightMutation,
  useUpdateFeedMutation,
  useUpdateMortalityMutation,
  useUpdateSaleMutation,
  useUpdateWeightMutation,
  type RootState,
} from '@farm/store';
import type { AuditMetadata } from '@farm/types';
import {
  STAGE_LABELS,
  formatAdgGrams,
  formatFcr,
  formatPercent,
  formatWeightKg,
} from '@farm/ui';
import { getCurrentGeoLocation } from '../../src/services/location';

type MobileTab =
  | 'overview'
  | 'weight'
  | 'feed'
  | 'mortality'
  | 'sale'
  | 'movement';

function AuditLine({ item }: { item: AuditMetadata }) {
  const dt = new Date(item.createdAt).toLocaleDateString('uk-UA');
  return (
    <Text style={styles.audit}>
      {dt} • {item.createdByName || 'Користувач'} [{item.createdPlatform}] →
      оновлено [{item.updatedPlatform}]
    </Text>
  );
}

export default function BatchMobileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const dispatch = useDispatch();
  const isOnline = useSelector((s: RootState) => s.offlineQueue.isOnline);
  const { data: batch } = useGetBatchDetailQuery(id);
  const { data: allBatches } = useGetBatchesQuery();
  const { data: mortTypes } = useGetDictionariesQuery({ type: 'MORTALITY_TYPE' });
  const { data: mortCauses } = useGetDictionariesQuery({
    type: 'MORTALITY_CAUSE',
  });

  const [changeStage] = useChangeBatchStageMutation();
  const [recordWeight] = useRecordWeightMutation();
  const [updateWeight] = useUpdateWeightMutation();
  const [deleteWeight] = useDeleteWeightMutation();

  const [recordFeed] = useRecordFeedMutation();
  const [updateFeed] = useUpdateFeedMutation();
  const [deleteFeed] = useDeleteFeedMutation();

  const [recordMortality] = useRecordMortalityMutation();
  const [updateMortality] = useUpdateMortalityMutation();
  const [deleteMortality] = useDeleteMortalityMutation();

  const [recordSale] = useRecordSaleMutation();
  const [updateSale] = useUpdateSaleMutation();
  const [deleteSale] = useDeleteSaleMutation();

  const [createMovement] = useCreateBatchMovementMutation();
  const [deleteMovement] = useDeleteBatchMovementMutation();

  const [tab, setTab] = useState<MobileTab>('overview');
  const [message, setMessage] = useState<string | null>(null);

  // Weight
  const [sampleCount, setSampleCount] = useState('30');
  const [totalWeightKg, setTotalWeightKg] = useState('');
  const [avgWeightKg, setAvgWeightKg] = useState('');

  // Feed
  const [feedType, setFeedType] = useState('Фінішер КК-58');
  const [feedQty, setFeedQty] = useState('');
  const [feedEnergy, setFeedEnergy] = useState('');

  // Mortality
  const [mortCount, setMortCount] = useState('1');
  const [mortAge, setMortAge] = useState('90');
  const [mortTotalKg, setMortTotalKg] = useState('');
  const [mortAvgKg, setMortAvgKg] = useState('');
  const [mortType, setMortType] = useState('');
  const [mortCause, setMortCause] = useState('');

  // Sale
  const [saleCount, setSaleCount] = useState('10');
  const [saleTotalKg, setSaleTotalKg] = useState('1100');
  const [salePrice, setSalePrice] = useState('68');
  const [saleBuyer, setSaleBuyer] = useState('');

  // Movement
  const [mvDirection, setMvDirection] = useState<'OUT' | 'IN'>('OUT');
  const [mvOtherId, setMvOtherId] = useState('');
  const [mvCount, setMvCount] = useState('10');

  const otherBatches = (allBatches ?? []).filter((b) => b.id !== id);

  async function handleSaveWeight() {
    const cnt = Number(sampleCount) || 30;
    const avg = Number(avgWeightKg);
    const tot = Number(totalWeightKg);
    if (!avg && !tot) return;
    const finalAvg = avg || Number((tot / cnt).toFixed(2));
    const finalTotal = tot || Number((avg * cnt).toFixed(2));

    const location = await getCurrentGeoLocation();
    if (isOnline) {
      await recordWeight({
        batchId: id,
        data: {
          sampleCount: cnt,
          totalWeightKg: finalTotal,
          avgWeightKg: finalAvg,
          location,
        },
      }).unwrap();
      setMessage('Зважування збережено!');
    } else {
      dispatch(
        enqueueMutation({
          clientMutationId: `mut-${Date.now()}`,
          type: 'RECORD_WEIGHT',
          batchId: id,
          payload: {
            sampleCount: cnt,
            totalWeightKg: finalTotal,
            avgWeightKg: finalAvg,
            location,
          },
          createdAt: new Date().toISOString(),
          status: 'PENDING',
        }),
      );
      setMessage('Офлайн: збережено в чергу.');
    }
    setAvgWeightKg('');
    setTotalWeightKg('');
  }

  async function handleSaveFeed() {
    const qty = Number(feedQty);
    if (!qty || qty <= 0) return;
    const location = await getCurrentGeoLocation();
    const energy = feedEnergy ? Number(feedEnergy) : null;
    if (isOnline) {
      await recordFeed({
        batchId: id,
        data: { feedType, quantityKg: qty, energyMj: energy, location },
      }).unwrap();
      setMessage('Витрату корму збережено!');
    } else {
      dispatch(
        enqueueMutation({
          clientMutationId: `mut-${Date.now()}`,
          type: 'RECORD_FEED',
          batchId: id,
          payload: { feedType, quantityKg: qty, energyMj: energy, location },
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
    const payload = {
      count: cnt,
      reason: 'DISEASE' as const,
      mortalityTypeName: mortType || mortTypes?.[0]?.name || null,
      mortalityCauseName: mortCause || mortCauses?.[0]?.name || null,
      ageDays: mortAge ? Number(mortAge) : null,
      totalWeightKg: mortTotalKg ? Number(mortTotalKg) : null,
      avgWeightKg: mortAvgKg ? Number(mortAvgKg) : null,
      location,
    };
    if (isOnline) {
      await recordMortality({ batchId: id, data: payload }).unwrap();
      setMessage('Падіж зафіксовано!');
    } else {
      dispatch(
        enqueueMutation({
          clientMutationId: `mut-${Date.now()}`,
          type: 'RECORD_MORTALITY',
          batchId: id,
          payload,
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
        pricePerKg: salePrice ? Number(salePrice) : null,
        buyerName: saleBuyer || null,
      },
    }).unwrap();
    setSaleBuyer('');
    setMessage('Продаж зареєстровано!');
  }

  async function handleSaveMovement() {
    const targetOther = mvOtherId || otherBatches[0]?.id;
    const cnt = Number(mvCount);
    if (!targetOther || !cnt) return;
    await createMovement({
      sourceBatchId: mvDirection === 'OUT' ? id : targetOther,
      targetBatchId: mvDirection === 'OUT' ? targetOther : id,
      count: cnt,
    }).unwrap();
    setMessage('Переміщення виконано!');
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom', 'left', 'right']}>
      <ScrollView style={styles.container}>
        <Text style={styles.title}>
          {batch?.code} — {batch?.name ?? 'Партія'}
        </Text>
        {batch && (
          <Text style={styles.meta}>
            {STAGE_LABELS[batch.stage]} • {batch.currentCount} гол. •{' '}
            {formatWeightKg(batch.currentAvgWeightKg)} •{' '}
            {formatAdgGrams(batch.adgGrams)}
          </Text>
        )}
        {message && <Text style={styles.msg}>{message}</Text>}

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.tabsScroll}
        >
          {(
            [
              ['overview', 'Огляд'],
              ['weight', 'Вага'],
              ['feed', 'Корм'],
              ['mortality', 'Смерть'],
              ['sale', 'Продаж'],
              ['movement', 'Переміщення'],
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
        </ScrollView>

        {tab === 'overview' && batch && (
          <View style={styles.card}>
            <Text style={styles.cardRow}>
              Поголівʼя: {batch.currentCount} / {batch.initialCount} гол.
            </Text>
            <Text style={styles.cardRow}>
              Сер. вага: {formatWeightKg(batch.currentAvgWeightKg)} (ціль{' '}
              {batch.targetWeightKg} кг)
            </Text>
            <Text style={styles.cardRow}>
              ADG: {formatAdgGrams(batch.adgGrams)} • FCR:{' '}
              {formatFcr(batch.fcr)}
            </Text>
            <Text style={styles.cardRow}>
              Падіж: {batch.mortalityCount} гол. (
              {formatPercent(batch.mortalityRate)})
            </Text>
            <Text style={styles.cardRow}>
              Корм: {batch.totalFeedConsumedKg} кг
            </Text>
            <Pressable
              style={[styles.btn, { backgroundColor: '#d97706', marginTop: 12 }]}
              onPress={async () => {
                const next =
                  batch.stage === 'NURSERY' ? 'FINISHING' : 'NURSERY';
                await changeStage({
                  batchId: id,
                  data: {
                    targetStage: next,
                    targetWeightKg: next === 'FINISHING' ? 115 : 30,
                  },
                }).unwrap();
                setMessage(`Тип змінено на ${STAGE_LABELS[next]}`);
              }}
            >
              <Text style={styles.btnText}>
                Змінити тип на{' '}
                {batch.stage === 'NURSERY' ? 'Відгодівлю' : 'Дорощування'}
              </Text>
            </Pressable>
          </View>
        )}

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
              value={totalWeightKg}
              onChangeText={(v) => {
                setTotalWeightKg(v);
                const c = Number(sampleCount);
                const t = Number(v);
                if (c > 0 && t > 0) setAvgWeightKg((t / c).toFixed(2));
              }}
              keyboardType="decimal-pad"
              placeholder="Жива вага групи (кг)"
            />
            <TextInput
              style={styles.input}
              value={avgWeightKg}
              onChangeText={(v) => {
                setAvgWeightKg(v);
                const c = Number(sampleCount);
                const a = Number(v);
                if (c > 0 && a > 0) setTotalWeightKg((a * c).toFixed(2));
              }}
              keyboardType="decimal-pad"
              placeholder="Середня вага 1 гол. (кг)"
            />
            <Pressable style={styles.btn} onPress={handleSaveWeight}>
              <Text style={styles.btnText}>Зберегти зважування (+GPS)</Text>
            </Pressable>
            {batch?.weights.map((w) => (
              <View key={w.id} style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowText}>
                    {w.sampleCount} гол. • сер. {w.avgWeightKg} кг • ADG{' '}
                    {w.adgGrams ?? '—'} г
                  </Text>
                  <AuditLine item={w} />
                </View>
                <View style={styles.rowActions}>
                  <Pressable
                    onPress={() =>
                      updateWeight({
                        id: w.id,
                        batchId: id,
                        data: { avgWeightKg: Number((w.avgWeightKg + 0.5).toFixed(1)) },
                      })
                    }
                  >
                    <Text style={styles.edit}>+0.5</Text>
                  </Pressable>
                  <Pressable onPress={() => deleteWeight({ id: w.id, batchId: id })}>
                    <Text style={styles.del}>Вид.</Text>
                  </Pressable>
                </View>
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
            <TextInput
              style={styles.input}
              value={feedEnergy}
              onChangeText={setFeedEnergy}
              keyboardType="decimal-pad"
              placeholder="Енергія (МДж, необовʼязково)"
            />
            <Pressable style={styles.btn} onPress={handleSaveFeed}>
              <Text style={styles.btnText}>Додати корм (+GPS)</Text>
            </Pressable>
            {batch?.feeds.map((f) => (
              <View key={f.id} style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowText}>
                    {f.feedType}: {f.quantityKg} кг
                  </Text>
                  <AuditLine item={f} />
                </View>
                <View style={styles.rowActions}>
                  <Pressable
                    onPress={() =>
                      updateFeed({
                        id: f.id,
                        batchId: id,
                        data: { quantityKg: f.quantityKg + 50 },
                      })
                    }
                  >
                    <Text style={styles.edit}>+50</Text>
                  </Pressable>
                  <Pressable onPress={() => deleteFeed({ id: f.id, batchId: id })}>
                    <Text style={styles.del}>Вид.</Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        )}

        {tab === 'mortality' && (
          <View>
            <Text style={styles.label}>Тип смерті (довідник):</Text>
            <ScrollView horizontal style={{ marginBottom: 8 }}>
              {mortTypes?.map((t) => (
                <Pressable
                  key={t.id}
                  onPress={() => setMortType(t.name)}
                  style={[
                    styles.chip,
                    (mortType || mortTypes[0]?.name) === t.name &&
                      styles.chipActive,
                  ]}
                >
                  <Text style={styles.chipText}>{t.name}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <Text style={styles.label}>Причина смерті (довідник):</Text>
            <ScrollView horizontal style={{ marginBottom: 8 }}>
              {mortCauses?.map((c) => (
                <Pressable
                  key={c.id}
                  onPress={() => setMortCause(c.name)}
                  style={[
                    styles.chip,
                    (mortCause || mortCauses[0]?.name) === c.name &&
                      styles.chipActive,
                  ]}
                >
                  <Text style={styles.chipText}>{c.name}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <TextInput
              style={styles.input}
              value={mortCount}
              onChangeText={setMortCount}
              keyboardType="number-pad"
              placeholder="Кількість голів"
            />
            <TextInput
              style={styles.input}
              value={mortAge}
              onChangeText={setMortAge}
              keyboardType="number-pad"
              placeholder="Вік (днів)"
            />
            <TextInput
              style={styles.input}
              value={mortTotalKg}
              onChangeText={(v) => {
                setMortTotalKg(v);
                const c = Number(mortCount);
                const t = Number(v);
                if (c > 0 && t > 0) setMortAvgKg((t / c).toFixed(2));
              }}
              keyboardType="decimal-pad"
              placeholder="Загальна вага (кг)"
            />
            <TextInput
              style={styles.input}
              value={mortAvgKg}
              onChangeText={(v) => {
                setMortAvgKg(v);
                const c = Number(mortCount);
                const a = Number(v);
                if (c > 0 && a > 0) setMortTotalKg((a * c).toFixed(2));
              }}
              keyboardType="decimal-pad"
              placeholder="Середня вага (кг)"
            />
            <Pressable
              style={[styles.btn, { backgroundColor: '#dc2626' }]}
              onPress={handleSaveMortality}
            >
              <Text style={styles.btnText}>Зафіксувати смерть (+GPS)</Text>
            </Pressable>
            {batch?.mortalities.map((m) => (
              <View key={m.id} style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowText}>
                    -{m.count} гол. ({m.mortalityTypeName ?? m.reason})
                  </Text>
                  <AuditLine item={m} />
                </View>
                <View style={styles.rowActions}>
                  <Pressable
                    onPress={() =>
                      updateMortality({
                        id: m.id,
                        batchId: id,
                        data: { count: m.count + 1 },
                      })
                    }
                  >
                    <Text style={styles.edit}>+1</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => deleteMortality({ id: m.id, batchId: id })}
                  >
                    <Text style={styles.del}>Вид.</Text>
                  </Pressable>
                </View>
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
            <TextInput
              style={styles.input}
              value={salePrice}
              onChangeText={setSalePrice}
              keyboardType="decimal-pad"
              placeholder="Ціна за кг"
            />
            <TextInput
              style={styles.input}
              value={saleBuyer}
              onChangeText={setSaleBuyer}
              placeholder="Покупець"
            />
            <Pressable style={styles.btn} onPress={handleSaveSale}>
              <Text style={styles.btnText}>Зареєструвати продаж</Text>
            </Pressable>
            {batch?.sales.map((s) => (
              <View key={s.id} style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowText}>
                    -{s.count} гол. • {s.totalWeightKg} кг
                  </Text>
                  <AuditLine item={s} />
                </View>
                <View style={styles.rowActions}>
                  <Pressable
                    onPress={() =>
                      updateSale({
                        id: s.id,
                        batchId: id,
                        data: { count: s.count + 1 },
                      })
                    }
                  >
                    <Text style={styles.edit}>+1</Text>
                  </Pressable>
                  <Pressable onPress={() => deleteSale({ id: s.id, batchId: id })}>
                    <Text style={styles.del}>Вид.</Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        )}

        {tab === 'movement' && (
          <View>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
              <Pressable
                style={[styles.chip, mvDirection === 'OUT' && styles.chipActive]}
                onPress={() => setMvDirection('OUT')}
              >
                <Text style={styles.chipText}>З цієї партії (-)</Text>
              </Pressable>
              <Pressable
                style={[styles.chip, mvDirection === 'IN' && styles.chipActive]}
                onPress={() => setMvDirection('IN')}
              >
                <Text style={styles.chipText}>В цю партію (+)</Text>
              </Pressable>
            </View>
            <ScrollView horizontal style={{ marginBottom: 10 }}>
              {otherBatches.map((b) => (
                <Pressable
                  key={b.id}
                  onPress={() => setMvOtherId(b.id)}
                  style={[
                    styles.chip,
                    (mvOtherId || otherBatches[0]?.id) === b.id &&
                      styles.chipActive,
                  ]}
                >
                  <Text style={styles.chipText}>
                    {b.code} ({b.currentCount})
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            <TextInput
              style={styles.input}
              value={mvCount}
              onChangeText={setMvCount}
              keyboardType="number-pad"
              placeholder="Кількість голів"
            />
            <Pressable style={styles.btn} onPress={handleSaveMovement}>
              <Text style={styles.btnText}>Виконати переміщення</Text>
            </Pressable>
            {batch?.movements.map((mv) => (
              <View key={mv.id} style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowText}>
                    {mv.targetBatchId === id ? `+${mv.count}` : `-${mv.count}`}{' '}
                    гол. ({mv.sourceBatchCode} → {mv.targetBatchCode})
                  </Text>
                  <AuditLine item={mv} />
                </View>
                <Pressable onPress={() => deleteMovement(mv.id)}>
                  <Text style={styles.del}>Вид.</Text>
                </Pressable>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f8fafc' },
  container: { flex: 1, padding: 16 },
  title: { fontSize: 18, fontWeight: '800', color: '#0f172a' },
  meta: { fontSize: 13, color: '#64748b', marginVertical: 6 },
  msg: { color: '#15803d', fontWeight: '600', marginBottom: 10 },
  label: { fontSize: 12, fontWeight: '700', color: '#475569', marginBottom: 4 },
  tabsScroll: { maxHeight: 40, marginBottom: 12 },
  tab: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#e2e8f0',
    marginRight: 6,
  },
  tabActive: { backgroundColor: '#15803d' },
  tabText: { fontSize: 12, fontWeight: '700', color: '#334155' },
  tabTextActive: { color: '#fff' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardRow: { fontSize: 14, color: '#0f172a', marginBottom: 6 },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },
  btn: {
    backgroundColor: '#15803d',
    borderRadius: 10,
    padding: 14,
    alignItems: 'center',
    marginBottom: 14,
  },
  btnText: { color: '#fff', fontWeight: '700' },
  chip: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginRight: 6,
  },
  chipActive: { backgroundColor: '#dcfce7', borderColor: '#15803d' },
  chipText: { fontSize: 12, fontWeight: '600', color: '#0f172a' },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  rowText: { fontSize: 13, fontWeight: '600', color: '#0f172a' },
  audit: { fontSize: 10, color: '#64748b', marginTop: 2 },
  rowActions: { flexDirection: 'row', gap: 10, marginLeft: 8 },
  edit: { fontSize: 12, color: '#0284c7', fontWeight: '700' },
  del: { fontSize: 12, color: '#dc2626', fontWeight: '700' },
});
