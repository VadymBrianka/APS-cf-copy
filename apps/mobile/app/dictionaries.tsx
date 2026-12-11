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
  useCreateDictionaryItemMutation,
  useDeleteDictionaryItemMutation,
  useGetDictionariesQuery,
} from '@farm/store';
import type { DictionaryType } from '@farm/types';
import { DICTIONARY_TYPE_LABELS } from '@farm/ui';

export default function DictionariesMobile() {
  const [type, setType] = useState<DictionaryType>('MORTALITY_TYPE');
  const { data: items } = useGetDictionariesQuery({ type });
  const [createItem] = useCreateDictionaryItemMutation();
  const [deleteItem] = useDeleteDictionaryItemMutation();
  const [name, setName] = useState('');

  async function handleAdd() {
    if (!name.trim()) return;
    await createItem({ type, name: name.trim() }).unwrap();
    setName('');
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom', 'left', 'right']}>
      <ScrollView style={styles.container}>
        <ScrollView horizontal style={{ marginBottom: 12 }}>
          {Object.entries(DICTIONARY_TYPE_LABELS).map(([k, label]) => (
            <Pressable
              key={k}
              onPress={() => setType(k as DictionaryType)}
              style={[styles.chip, type === k && styles.chipActive]}
            >
              <Text style={styles.chipText}>{label}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Новий запис довідника"
        />
        <Pressable style={styles.btn} onPress={handleAdd}>
          <Text style={styles.btnText}>Додати в довідник</Text>
        </Pressable>
        {items?.map((item) => (
          <View key={item.id} style={styles.row}>
            <Text style={styles.rowText}>{item.name}</Text>
            <Pressable onPress={() => deleteItem(item.id)}>
              <Text style={styles.del}>Вид.</Text>
            </Pressable>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f8fafc' },
  container: { flex: 1, padding: 16 },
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
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  rowText: { fontSize: 13, fontWeight: '600' },
  del: { fontSize: 12, color: '#dc2626', fontWeight: '700' },
});
