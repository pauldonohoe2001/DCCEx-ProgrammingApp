import React, { useState, useRef } from 'react';
import { View, FlatList, StyleSheet } from 'react-native';
import { Text, TextInput, Button, IconButton } from 'react-native-paper';
import { useStore } from '../store';
import { sendCommand, commands } from '../services/dccex';
import { theme, spacing } from '../theme';

const ENTRY_COLOURS = {
  tx: theme.colors.primary,
  rx: theme.colors.success,
  system: theme.colors.warning,
};

export default function ConsoleScreen() {
  const { consoleLog, addConsoleEntry, clearConsole, connected } = useStore();
  const [input, setInput] = useState('');
  const listRef = useRef(null);

  function handleSend() {
    const cmd = input.trim();
    if (!cmd || !connected) return;
    sendCommand(cmd);
    addConsoleEntry('tx', cmd);
    setInput('');
  }

  return (
    <View style={styles.container}>
      <View style={styles.toolbar}>
        <Text style={styles.toolbarTitle}>Command Console</Text>
        <IconButton icon="trash-can-outline" iconColor={theme.colors.onSurfaceVariant} onPress={clearConsole} />
      </View>

      <FlatList
        ref={listRef}
        data={consoleLog}
        keyExtractor={(_, i) => String(i)}
        style={styles.log}
        contentContainerStyle={styles.logContent}
        inverted
        renderItem={({ item }) => (
          <View style={styles.logEntry}>
            <Text style={[styles.direction, { color: ENTRY_COLOURS[item.direction] || theme.colors.onSurface }]}>
              {item.direction.toUpperCase()}
            </Text>
            <Text style={styles.logText}>{item.text}</Text>
            <Text style={styles.logTime}>{new Date(item.timestamp).toLocaleTimeString()}</Text>
          </View>
        )}
      />

      <View style={styles.inputRow}>
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder="e.g. <R 1 1 1>"
          mode="outlined"
          style={styles.input}
          onSubmitEditing={handleSend}
          autoCapitalize="characters"
          autoCorrect={false}
        />
        <Button mode="contained" onPress={handleSend} disabled={!connected || !input.trim()} style={styles.sendBtn}>
          Send
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.md, paddingTop: spacing.sm },
  toolbarTitle: { color: theme.colors.primary, fontWeight: '700', fontSize: 16 },
  log: { flex: 1, paddingHorizontal: spacing.md },
  logContent: { gap: 2, paddingVertical: spacing.sm },
  logEntry: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start', paddingVertical: 3 },
  direction: { fontSize: 11, fontWeight: '700', width: 44, marginTop: 1 },
  logText: { flex: 1, color: theme.colors.onSurface, fontFamily: 'monospace', fontSize: 13 },
  logTime: { color: theme.colors.onSurfaceVariant, fontSize: 11 },
  inputRow: { flexDirection: 'row', padding: spacing.md, gap: spacing.sm, alignItems: 'center', borderTopWidth: 1, borderTopColor: theme.colors.outline },
  input: { flex: 1, backgroundColor: theme.colors.background },
  sendBtn: { alignSelf: 'center' },
});
