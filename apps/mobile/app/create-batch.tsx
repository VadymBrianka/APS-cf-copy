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
import { useRouter } from 'expo-router';
import {
  useCreateBatchMutation,
  useGetFarmUnitsQuery,
  useGetFarmsQuery,
} from '@farm/store';
import type { ProductionStage } from '@farm/types';

export default function CreateBatchMobile() {
  const router = useRouter();
  const { data: farms } = useGetFarmsQuery();
  const [farmId, setFarmId] = useState('');
  const activeFarmId = farmId || farms?.[0]?.id || '';
  const { data: units } = useGetFarmUnitsQuery(
    activeFarmId ? { farmId: activeFarmId } : undefined,
    { skip: !activeFarmId },
  );
  const [createBatch, { isLoading }] = useCreateBatchMutation();

  const [code, setCode] = useState('NUR-2026-M1');
  const [name, setName] = useState('');
  const [stage, setStage] = useState<ProductionStage>('NURSERY');
  const [genetics, setGenetics] = useState('DanBred');
  const [initialCount, setInitialCount] = useState('200');
  const [avgStartWeightKg, setAvgStartWeightKg] = useState('7.5');
  const [targetWeightKg, setTargetWeightKg] = useState('30');
  const [unitId, setUnitId] = useState('');
  const [err, setErr] = useState<string | null>(null);

  async function handleSubmit() {
    setErr(null);
    const chosenUnit = unitId || units?.[0]?.id;
    try {
      await createBatch({
        code,
        name: name || code,
        stage,
        genetics,
        farmId: activeFarmId || null,
        placements: chosenUnit
          ? [{ unitId: chosenUnit, headcount: Number(initialCount) }]
          : undefined,
        initialCount: Number(initialCount),
        avgStartWeightKg: Number(avgStartWeightKg),
        targetWeightKg: Number(targetWeightKg),
        startDate: new Date().toISOString().slice(0, 10),
      }).unwrap();
      router.back();
    } catch (e: unknown) {
      setErr((e as { data?: { error?: string } })?.data?.error ?? 'Помилка');
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom', 'left', 'right']}>
      <ScrollView style={styles.container}>
        {err && <Text style={styles.err}>{err}</Text>}
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
          {(['NURSERY', 'FINISHING'] as ProductionStage[]).map((s) => (
            <Pressable
              key={s}
              onPress={() => {
                setStage(s);
                setTargetWeightKg(s === 'NURSERY' ? '30' : '115');
              }}
              style={[styles.chip, stage === s && styles.chipActive]}
            >
              <Text style={styles.chipText}>
                {s === 'NURSERY' ? 'Дорощування' : 'Відгодівля'}
              </Text>
            </Pressable>
          ))}
        </View>
        <ScrollView horizontal style={{ marginBottom: 10 }}>
          {farms?.map((f) => (
            <Pressable
              key={f.id}
              onPress={() => setFarmId(f.id)}
              style={[styles.chip, activeFarmId === f.id && styles.chipActive]}
            >
              <Text style={styles.chipText}>{f.name}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <ScrollView horizontal style={{ marginBottom: 10 }}>
          {units?.map((u) => (
            <Pressable
              key={u.id}
              onPress={() => setUnitId(u.id)}
              style={[
                styles.chip,
                (unitId || units[0]?.id) === u.id && styles.chipActive,
              ]}
            >
              <Text style={styles.chipText}>{u.name}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <TextInput
          style={styles.input}
          value={code}
          onChangeText={setCode}
          placeholder="Код партії"
        />
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Назва партії"
        />
        <TextInput
          style={styles.input}
          value={genetics}
          onChangeText={setGenetics}
          placeholder="Генетика"
        />
        <TextInput
          style={styles.input}
          value={initialCount}
          onChangeText={setInitialCount}
          keyboardType="number-pad"
          placeholder="Кількість голів"
        />
        <TextInput
          style={styles.input}
          value={avgStartWeightKg}
          onChangeText={setAvgStartWeightKg}
          keyboardType="decimal-pad"
          placeholder="Середня вага старту (кг)"
        />
        <TextInput
          style={styles.input}
          value={targetWeightKg}
          onChangeText={setTargetWeightKg}
          keyboardType="decimal-pad"
          placeholder="Цільова вага (кг)"
        />
        <Pressable style={styles.btn} onPress={handleSubmit} disabled={isLoading}>
          <Text style={styles.btnText}>
            {isLoading ? 'Створення...' : 'Створити партію'}
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f8fafc' },
  container: { flex: 1, padding: 16 },
  err: { color: '#dc2626', marginBottom: 10 },
  chip: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 6,
  },
  chipActive: { backgroundColor: '#dcfce7', borderColor: '#15803d' },
  chipText: { fontSize: 12, fontWeight: '600' },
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
  },
  btnText: { color: '#fff', fontWeight: '700' },
});
