import React, { useState } from 'react';
import { View, FlatList, StyleSheet } from 'react-native';
import { Text, Card, Button, FAB, Portal, Modal, TextInput, Chip } from 'react-native-paper';
import { useStore } from '../store';
import { theme, spacing } from '../theme';
import { MANUFACTURER_IDS } from '../data/decoderTemplates';

export default function RosterScreen({ navigation }) {
  const { roster, addLoco, removeLoco, setActiveLoco } = useStore();
  const [modalVisible, setModalVisible] = useState(false);
  const [form, setForm] = useState({ name: '', address: '', decoderType: '', notes: '' });

  function handleAdd() {
    if (!form.name.trim() || !form.address.trim()) return;
    addLoco({
      name: form.name.trim(),
      address: parseInt(form.address),
      decoderType: form.decoderType.trim(),
      notes: form.notes.trim(),
    });
    setForm({ name: '', address: '', decoderType: '', notes: '' });
    setModalVisible(false);
  }

  function handleSelect(loco) {
    setActiveLoco(loco);
    navigation.navigate('CVProgramming');
  }

  function getDecoderLabel(loco) {
    if (loco.cv8Brand) return loco.cv8Brand;
    if (loco.decoderType) return loco.decoderType;
    return 'Unknown decoder';
  }

  return (
    <View style={styles.container}>
      {roster.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No locomotives in roster.</Text>
          <Text style={styles.emptyHint}>Tap + to add a locomotive.</Text>
        </View>
      ) : (
        <FlatList
          data={roster}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <Card style={styles.card} onPress={() => handleSelect(item)}>
              <Card.Content>
                <View style={styles.cardHeader}>
                  <Text variant="titleMedium" style={styles.locoName}>{item.name}</Text>
                  <Chip compact style={styles.addressChip}>Addr {item.address}</Chip>
                </View>
                <Text style={styles.decoderText}>{getDecoderLabel(item)}</Text>
                {item.notes ? <Text style={styles.notes}>{item.notes}</Text> : null}
                {item.snapshots?.length > 0 && (
                  <Text style={styles.snapshotHint}>{item.snapshots.length} snapshot{item.snapshots.length > 1 ? 's' : ''} saved</Text>
                )}
              </Card.Content>
              <Card.Actions>
                <Button onPress={() => handleSelect(item)}>Program</Button>
                <Button onPress={() => removeLoco(item.id)} textColor={theme.colors.error}>Remove</Button>
              </Card.Actions>
            </Card>
          )}
        />
      )}

      <Portal>
        <Modal visible={modalVisible} onDismiss={() => setModalVisible(false)} contentContainerStyle={styles.modal}>
          <Text variant="titleLarge" style={styles.modalTitle}>Add Locomotive</Text>

          <TextInput label="Name" value={form.name} onChangeText={(v) => setForm((f) => ({ ...f, name: v }))}
            mode="outlined" style={styles.input} />
          <TextInput label="DCC Address" value={form.address} onChangeText={(v) => setForm((f) => ({ ...f, address: v }))}
            mode="outlined" keyboardType="numeric" style={styles.input} />
          <TextInput label="Decoder type (optional)" value={form.decoderType} onChangeText={(v) => setForm((f) => ({ ...f, decoderType: v }))}
            mode="outlined" style={styles.input} />
          <TextInput label="Notes (optional)" value={form.notes} onChangeText={(v) => setForm((f) => ({ ...f, notes: v }))}
            mode="outlined" multiline numberOfLines={3} style={styles.input} />

          <View style={styles.modalActions}>
            <Button onPress={() => setModalVisible(false)}>Cancel</Button>
            <Button mode="contained" onPress={handleAdd} disabled={!form.name.trim() || !form.address.trim()}>Add</Button>
          </View>
        </Modal>
      </Portal>

      <FAB icon="plus" style={styles.fab} onPress={() => setModalVisible(true)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  list: { padding: spacing.md, gap: spacing.sm },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: spacing.sm },
  emptyText: { color: theme.colors.onSurface, fontSize: 16 },
  emptyHint: { color: theme.colors.onSurfaceVariant, fontSize: 14 },
  card: { backgroundColor: theme.colors.surface },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.xs },
  locoName: { color: theme.colors.primary, fontWeight: '700', flex: 1 },
  addressChip: { backgroundColor: theme.colors.surfaceVariant },
  decoderText: { color: theme.colors.onSurfaceVariant, fontSize: 13, marginBottom: spacing.xs },
  notes: { color: theme.colors.onSurface, fontSize: 13, fontStyle: 'italic' },
  snapshotHint: { color: theme.colors.success, fontSize: 12, marginTop: spacing.xs },
  modal: { backgroundColor: theme.colors.surface, margin: spacing.lg, padding: spacing.lg, borderRadius: 12 },
  modalTitle: { color: theme.colors.primary, fontWeight: '700', marginBottom: spacing.md },
  input: { marginBottom: spacing.sm, backgroundColor: theme.colors.background },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm, marginTop: spacing.sm },
  fab: { position: 'absolute', right: spacing.md, bottom: spacing.md, backgroundColor: theme.colors.primary },
});
