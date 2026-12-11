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
  useCreateFarmUnitMutation,
  useDeleteFarmUnitMutation,
  useGetFarmUnitsQuery,
  useGetFarmsQuery,
} from '@farm/store';
import { ANIMAL_TYPE_LABELS, FARM_UNIT_TYPE_LABELS } from '@farm/ui';

export default function StructureMobile() {
  const { data: farms } = useGetFarmsQuery();
  const [farmId, setFarmId] = useState('');
  const activeFarm = farmId || farms?.[0]?.id || '';
  const { data: units } = useGetFarmUnitsQuery(
    activeFarm ? { farmId: activeFarm } : undefined,
    { skip: !activeFarm },
  );
  const [createUnit] = useCreateFarmUnitMutation();
  const [deleteUnit] = useDeleteFarmUnitMutation();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [err, setErr] = useState<string | null>(null);

  async function handleAdd() {
    setErr(null);
    try {
      await createUnit({
        farmId: activeFarm,
        name,
        code,
        unitType: 'SECTOR',
        animalType: 'NURSERY',
        capacity: 200,
      }).unwrap();
      setName('');
      setCode('');
    } catch (e: unknown) {
      setErr((e as { data?: { error?: string } })?.data?.error ?? 'Помилка');
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom', 'left', 'right']}>
      <ScrollView style={styles.container}>
        <ScrollView horizontal style={{ marginBottom: 10 }}>
          {farms?.map((f) => (
            <Pressable
              key={f.id}
              onPress={() => setFarmId(f.id)}
              style={[styles.chip, activeFarm === f.id && styles.chipActive]}
            >
              <Text style={styles.chipText}>{f.name}</Text>
            </Pressable>
          ))}
        </ScrollView>
        {err && <Text style={styles.err}>{err}</Text>}
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Назва відділення"
        />
        <TextInput
          style={styles.input}
          value={code}
          onChangeText={setCode}
          placeholder="Код (напр. SEC-09)"
        />
        <Pressable style={styles.btn} onPress={handleAdd}>
          <Text style={styles.btnText}>Додати відділення</Text>
        </Pressable>
        {units?.map((u) => (
          <View key={u.id} style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowText}>
                {u.name} ({FARM_UNIT_TYPE_LABELS[u.unitType]})
              </Text>
              <Text style={styles.sub}>
                {ANIMAL_TYPE_LABELS[u.animalType]} • {u.occupiedCount}/
                {u.capacity}
              </Text>
            </View>
            {u.hasLinkedRecords ? (
              <Text style={styles.lock}>🔒</Text>
            ) : (
              <Pressable
                onPress={async () => {
                  try {
                    await deleteUnit(u.id).unwrap();
                  } catch (e: unknown) {
                    setErr(
                      (e as { data?: { error?: string } })?.data?.error ??
                        'Заблоковано',
                    );
                  }
                }}
              >
                <Text style={styles.del}>Вид.</Text>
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
  err: { color: '#dc2626', marginBottom: 8, fontSize: 12 },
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
    padding: 12,
    alignItems: 'center',
    marginBottom: 14,
  },
  btnText: { color: '#fff', fontWeight: '700' },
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
  rowText: { fontSize: 13, fontWeight: '700' },
  sub: { fontSize: 11, color: '#64748b', marginTop: 2 },
  lock: { fontSize: 14 },
  del: { fontSize: 12, color: '#dc2626', fontWeight: '700' },
});
