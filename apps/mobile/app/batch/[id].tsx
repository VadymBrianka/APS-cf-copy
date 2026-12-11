import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useDispatch, useSelector } from 'react-redux';
import {
  enqueueMutation,
  useGetBatchDetailQuery,
  useRecordWeightMutation,
  type RootState,
} from '@farm/store';
import { formatWeightKg } from '@farm/ui';
import { getCurrentGeoLocation } from '../../src/services/location';

export default function BatchMobileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const dispatch = useDispatch();
  const isOnline = useSelector((s: RootState) => s.offlineQueue.isOnline);
  const { data: batch } = useGetBatchDetailQuery(id);
  const [recordWeight] = useRecordWeightMutation();

  const [avgWeightKg, setAvgWeightKg] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  async function handleSaveWeight() {
    const weight = Number(avgWeightKg);
    if (!weight || weight <= 0) return;

    const location = await getCurrentGeoLocation();

    if (isOnline) {
      await recordWeight({
        batchId: id,
        data: { sampleCount: 30, avgWeightKg: weight, location },
      }).unwrap();
      setMessage('Зважування збережено на сервер!');
    } else {
      dispatch(
        enqueueMutation({
          clientMutationId: `mut-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          type: 'RECORD_WEIGHT',
          batchId: id,
          payload: { sampleCount: 30, avgWeightKg: weight, location },
          createdAt: new Date().toISOString(),
          status: 'PENDING',
        }),
      );
      setMessage('Офлайн: збережено в чергу синхронізації (з GPS).');
    }
    setAvgWeightKg('');
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{batch?.name ?? 'Партія'}</Text>
      {batch && (
        <Text style={styles.meta}>
          Поголівʼя: {batch.currentCount} • Вага: {formatWeightKg(batch.currentAvgWeightKg)}
        </Text>
      )}
      {message && <Text style={styles.msg}>{message}</Text>}
      <TextInput
        style={styles.input}
        value={avgWeightKg}
        onChangeText={setAvgWeightKg}
        keyboardType="decimal-pad"
        placeholder="Середня вага вибірки (кг)"
      />
      <Pressable style={styles.btn} onPress={handleSaveWeight}>
        <Text style={styles.btnText}>
          {isOnline ? 'Зберегти зважування (+GPS)' : 'Зберегти офлайн (+GPS)'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#f8fafc' },
  title: { fontSize: 20, fontWeight: '800', color: '#0f172a' },
  meta: { fontSize: 14, color: '#64748b', marginVertical: 8 },
  msg: { color: '#15803d', fontWeight: '600', marginBottom: 10 },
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
  },
  btnText: { color: '#fff', fontWeight: '700' },
});
