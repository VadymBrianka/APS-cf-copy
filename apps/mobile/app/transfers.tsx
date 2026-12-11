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
import {
  useConfirmTransferMutation,
  useCreateTransferMutation,
  useGetFarmUnitsQuery,
  useGetFarmsQuery,
  useGetTransfersQuery,
} from '@farm/store';
import type { InterFarmTransfer, ProductionStage } from '@farm/types';

export default function TransfersMobile() {
  const { data: farms } = useGetFarmsQuery();
  const { data: transfers } = useGetTransfersQuery();
  const { data: allUnits } = useGetFarmUnitsQuery();
  const [createTransfer] = useCreateTransferMutation();
  const [confirmTransfer] = useConfirmTransferMutation();

  const [sentCount, setSentCount] = useState('30');
  const [sentTotalKg, setSentTotalKg] = useState('900');
  const [active, setActive] = useState<InterFarmTransfer | null>(null);
  const [recCount, setRecCount] = useState('');
  const [recTotalKg, setRecTotalKg] = useState('');
  const [transitMort, setTransitMort] = useState('0');
  const [stage, setStage] = useState<ProductionStage>('FINISHING');
  const [msg, setMsg] = useState<string | null>(null);

  async function handleSend() {
    if (!farms || farms.length < 2) return;
    const c = Number(sentCount);
    const kg = Number(sentTotalKg);
    await createTransfer({
      fromFarmId: farms[0].id,
      toFarmId: farms[1].id,
      animalType: 'NURSERY',
      pigCategory: 'Поросята на дорощуванні',
      sentCount: c,
      sentTotalWeightKg: kg,
      sentAvgWeightKg: Number((kg / c).toFixed(2)),
    }).unwrap();
    setMsg('Переміщення відправлено!');
  }

  async function handleConfirm() {
    if (!active) return;
    const c = Number(recCount);
    const kg = Number(recTotalKg);
    const unit = allUnits?.find((u) => u.farmId === active.toFarmId);
    if (!unit) return;
    await confirmTransfer({
      id: active.id,
      data: {
        receivedCount: c,
        receivedTotalWeightKg: kg,
        receivedAvgWeightKg: c > 0 ? Number((kg / c).toFixed(2)) : 0,
        transitMortalityCount: Number(transitMort),
        mode: 'NEW_BATCH',
        newBatchName: active.sourceBatchName || 'Прийнята партія',
        newBatchStage: stage,
        genetics: 'DanBred',
        targetWeightKg: stage === 'NURSERY' ? 30 : 115,
        placements: [{ unitId: unit.id, headcount: c }],
      },
    }).unwrap();
    setActive(null);
    setMsg('Приймання підтверджено!');
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom', 'left', 'right']}>
      <ScrollView style={styles.container}>
        {msg && <Text style={styles.msg}>{msg}</Text>}

        {active && (
          <View style={styles.confirmBox}>
            <Text style={styles.cardTitle}>
              Приймання: {active.fromFarmName} → {active.toFarmName}
            </Text>
            <TextInput
              style={styles.input}
              value={recCount}
              onChangeText={setRecCount}
              keyboardType="number-pad"
              placeholder="Прийнято (голів)"
            />
            <TextInput
              style={styles.input}
              value={recTotalKg}
              onChangeText={setRecTotalKg}
              keyboardType="decimal-pad"
              placeholder="Фактична вага (кг)"
            />
            <TextInput
              style={styles.input}
              value={transitMort}
              onChangeText={setTransitMort}
              keyboardType="number-pad"
              placeholder="Загинуло в дорозі"
            />
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
              {(['NURSERY', 'FINISHING'] as ProductionStage[]).map((s) => (
                <Pressable
                  key={s}
                  onPress={() => setStage(s)}
                  style={[styles.chip, stage === s && styles.chipActive]}
                >
                  <Text style={styles.chipText}>
                    {s === 'NURSERY' ? 'Дорощування' : 'Відгодівля'}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Pressable style={styles.btn} onPress={handleConfirm}>
              <Text style={styles.btnText}>Підтвердити приймання</Text>
            </Pressable>
          </View>
        )}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Швидке відправлення між фермами</Text>
          <TextInput
            style={styles.input}
            value={sentCount}
            onChangeText={setSentCount}
            keyboardType="number-pad"
            placeholder="Кількість голів"
          />
          <TextInput
            style={styles.input}
            value={sentTotalKg}
            onChangeText={setSentTotalKg}
            keyboardType="decimal-pad"
            placeholder="Жива вага (кг)"
          />
          <Pressable style={styles.btn} onPress={handleSend}>
            <Text style={styles.btnText}>Відправити на іншу ферму</Text>
          </Pressable>
        </View>

        {transfers?.map((t) => (
          <View key={t.id} style={styles.card}>
            <Text style={styles.cardTitle}>
              {t.fromFarmName} → {t.toFarmName}
            </Text>
            <Text style={styles.meta}>
              {t.status} • {t.sentCount} гол. ({t.sentTotalWeightKg} кг)
            </Text>
            {t.status === 'PENDING' && (
              <Pressable
                style={[styles.btn, { backgroundColor: '#d97706', marginTop: 8 }]}
                onPress={() => {
                  setActive(t);
                  setRecCount(String(t.sentCount));
                  setRecTotalKg(String(t.sentTotalWeightKg));
                }}
              >
                <Text style={styles.btnText}>Підтвердити приймання</Text>
              </Pressable>
            )}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f8fafc' },
  container: { flex: 1, padding: 16 },
  msg: { color: '#15803d', fontWeight: '700', marginBottom: 10 },
  confirmBox: {
    backgroundColor: '#fef3c7',
    padding: 14,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#f59e0b',
  },
  card: {
    backgroundColor: '#fff',
    padding: 14,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardTitle: { fontSize: 15, fontWeight: '700', marginBottom: 6 },
  meta: { fontSize: 12, color: '#64748b' },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
  },
  btn: {
    backgroundColor: '#15803d',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  chip: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  chipActive: { backgroundColor: '#dcfce7', borderColor: '#15803d' },
  chipText: { fontSize: 12, fontWeight: '600' },
});
