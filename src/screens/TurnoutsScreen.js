import React, { useState } from 'react';
import { View, FlatList, StyleSheet } from 'react-native';
import { Text, Card, Button, FAB, Portal, Modal, TextInput } from 'react-native-paper';
import { useStore } from '../store';
import { sendCommand, commands } from '../services/dccex';
import { theme, spacing } from '../theme';

export default function TurnoutsScreen() {
  const { turnouts, addTurnout, updateTurnout, removeTurnout, connected, addConsoleEntry } = useStore();
  const [modalVisible, setModalVisible] = useState(false);
  const [form, setForm] = useState({ name: '', address: '', subAddress: '0' });

  function handleAdd() {
    if (!form.name.trim() || !form.address.trim()) return;
    const id = Date.now();
    addTurnout({ name: form.name.trim(), address: parseInt(form.address), subAddress: parseInt(form.subAddress || '0') });
    // Define on command station
    sendCommand(commands.defineTurnout(id, parseInt(form.address), parseInt(form.subAddress || '0')));
    setForm({ name: '', address: '', subAddress: '0' });
    setModalVisible(false);
  }

  function handleToggle(t) {
    if (!connected) return;
    const newThrown = !t.thrown;
    const cmd = newThrown ? commands.throwTurnout(t.address) : commands.closeTurnout(t.address);
    sendCommand(cmd);
    addConsoleEntry('tx', cmd);
    updateTurnout(t.id, { thrown: newThrown });
  }

  return (
    <View style={styles.container}>
      {turnouts.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No turnouts defined.</Text>
          <Text style={styles.emptyHint}>Tap + to add a turnout.</Text>
        </View>
      ) : (
        <FlatList
          data={turnouts}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <Card style={styles.card}>
              <Card.Content>
                <View style={styles.cardHeader}>
                  <Text variant="titleMedium" style={styles.turnoutName}>{item.name}</Text>
                  <Text style={[styles.state, { color: item.thrown ? theme.colors.primary : theme.colors.onSurfaceVariant }]}>
                    {item.thrown ? 'THROWN' : 'CLOSED'}
                  </Text>
                </View>
                <Text style={styles.meta}>Addr {item.address} · Sub {item.subAddress}</Text>
              </Card.Content>
              <Card.Actions>
                <Button
                  mode={!item.thrown ? 'contained' : 'outlined'}
                  onPress={() => item.thrown && handleToggle(item)}
                  disabled={!connected || !item.thrown}
                  compact
                >
                  Close
                </Button>
                <Button
                  mode={item.thrown ? 'contained' : 'outlined'}
                  onPress={() => !item.thrown && handleToggle(item)}
                  disabled={!connected || item.thrown}
                  compact
                >
                  Throw
                </Button>
                <Button onPress={() => removeTurnout(item.id)} textColor={theme.colors.error} compact>Remove</Button>
              </Card.Actions>
            </Card>
          )}
        />
      )}

      <Portal>
        <Modal visible={modalVisible} onDismiss={() => setModalVisible(false)} contentContainerStyle={styles.modal}>
          <Text variant="titleLarge" style={styles.modalTitle}>Add Turnout</Text>
          <TextInput label="Name" value={form.name} onChangeText={(v) => setForm((f) => ({ ...f, name: v }))}
            mode="outlined" style={styles.input} />
          <TextInput label="DCC Address" value={form.address} onChangeText={(v) => setForm((f) => ({ ...f, address: v }))}
            mode="outlined" keyboardType="numeric" style={styles.input} />
          <TextInput label="Sub-address (0–3)" value={form.subAddress} onChangeText={(v) => setForm((f) => ({ ...f, subAddress: v }))}
            mode="outlined" keyboardType="numeric" style={styles.input} />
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
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  turnoutName: { color: theme.colors.primary, fontWeight: '700' },
  state: { fontWeight: '700', fontSize: 13, letterSpacing: 1 },
  meta: { color: theme.colors.onSurfaceVariant, fontSize: 13, marginTop: spacing.xs },
  modal: { backgroundColor: theme.colors.surface, margin: spacing.lg, padding: spacing.lg, borderRadius: 12 },
  modalTitle: { color: theme.colors.primary, fontWeight: '700', marginBottom: spacing.md },
  input: { marginBottom: spacing.sm, backgroundColor: theme.colors.background },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm, marginTop: spacing.sm },
  fab: { position: 'absolute', right: spacing.md, bottom: spacing.md, backgroundColor: theme.colors.primary },
});
