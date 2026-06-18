import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { Text, TextInput, Button, Card, HelperText } from 'react-native-paper';
import { useStore } from '../store';
import { connect, disconnect } from '../services/dccex';
import { theme, spacing } from '../theme';

export default function ConnectionScreen() {
  const { host, port, connected, connectionError, setConnectionSettings, setConnected, setConnectionError, addConsoleEntry } = useStore();
  const [hostInput, setHostInput] = useState(host);
  const [portInput, setPortInput] = useState(port);
  const [connecting, setConnecting] = useState(false);

  function handleConnect() {
    if (!hostInput.trim()) return;
    setConnecting(true);
    setConnectionSettings(hostInput.trim(), portInput.trim() || '2560');

    connect(hostInput.trim(), parseInt(portInput || '2560'), {
      onConnect: () => {
        setConnected(true);
        setConnecting(false);
        addConsoleEntry('system', `Connected to ${hostInput}:${portInput}`);
      },
      onError: (msg) => {
        setConnectionError(msg);
        setConnecting(false);
        addConsoleEntry('system', `Error: ${msg}`);
      },
      onClose: () => {
        setConnected(false);
        addConsoleEntry('system', 'Connection closed — reconnecting...');
      },
      onData: (line) => {
        addConsoleEntry('rx', line);
      },
    });
  }

  function handleDisconnect() {
    disconnect();
    setConnected(false);
    addConsoleEntry('system', 'Disconnected');
  }

  return (
    <View style={styles.container}>
      <Card style={styles.card}>
        <Card.Content>
          <Text variant="titleMedium" style={styles.sectionTitle}>Command Station</Text>

          <TextInput
            label="IP Address"
            value={hostInput}
            onChangeText={setHostInput}
            mode="outlined"
            placeholder="192.168.1.100"
            keyboardType="numeric"
            style={styles.input}
            disabled={connected}
          />

          <TextInput
            label="Port"
            value={portInput}
            onChangeText={setPortInput}
            mode="outlined"
            placeholder="2560"
            keyboardType="numeric"
            style={styles.input}
            disabled={connected}
          />

          {connectionError && (
            <HelperText type="error" visible>{connectionError}</HelperText>
          )}

          {connected ? (
            <Button
              mode="contained"
              onPress={handleDisconnect}
              style={styles.button}
              buttonColor={theme.colors.error}
            >
              Disconnect
            </Button>
          ) : (
            <Button
              mode="contained"
              onPress={handleConnect}
              loading={connecting}
              disabled={connecting || !hostInput.trim()}
              style={styles.button}
            >
              Connect
            </Button>
          )}
        </Card.Content>
      </Card>

      <View style={styles.statusRow}>
        <View style={[styles.dot, { backgroundColor: connected ? theme.colors.success : theme.colors.error }]} />
        <Text style={styles.statusText}>{connected ? `Connected to ${host}:${port}` : 'Not connected'}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: spacing.md, backgroundColor: theme.colors.background },
  card: { backgroundColor: theme.colors.surface, marginBottom: spacing.md },
  sectionTitle: { color: theme.colors.primary, marginBottom: spacing.md, fontWeight: '700' },
  input: { marginBottom: spacing.sm, backgroundColor: theme.colors.background },
  button: { marginTop: spacing.sm },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md },
  dot: { width: 10, height: 10, borderRadius: 5 },
  statusText: { color: theme.colors.onSurface, fontSize: 14 },
});
