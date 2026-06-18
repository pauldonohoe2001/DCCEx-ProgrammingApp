import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, Alert } from 'react-native';
import { Text, Card, Button, TextInput, SegmentedButtons, Chip, ProgressBar, Divider } from 'react-native-paper';
import { useStore } from '../store';
import { sendCommand, commands, parseResponse } from '../services/dccex';
import { COMMON_CVS, CV29_BITS, DECODER_TEMPLATES, MANUFACTURER_IDS } from '../data/decoderTemplates';
import { theme, spacing } from '../theme';

const MODE_PROG = 'prog';
const MODE_MAIN = 'main';

export default function CVProgrammingScreen({ navigation }) {
  const { activeLoco, connected, cvResults, cvHistory, setCVResult, addCVHistory, updateLoco, saveSnapshot, roster } = useStore();
  const [mode, setMode] = useState(MODE_PROG);
  const [cvInput, setCvInput] = useState('');
  const [valueInput, setValueInput] = useState('');
  const [pendingCV, setPendingCV] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [tab, setTab] = useState('quick'); // quick | full | history | snapshot

  if (!activeLoco) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>No locomotive selected.</Text>
        <Button onPress={() => navigation.navigate('Roster')}>Go to Roster</Button>
      </View>
    );
  }

  const loco = roster.find((l) => l.id === activeLoco.id) || activeLoco;

  function waitForResponse(cv, timeoutMs = 5000) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        window.__dccex_pending = null;
        reject(new Error('Timeout — no response from command station'));
      }, timeoutMs);

      // Attach a one-shot listener via global (simple approach for RN)
      window.__dccex_pending = (line) => {
        const parsed = parseResponse(line);
        if (parsed.type === 'cv_result' && parsed.cv === cv) {
          clearTimeout(timer);
          window.__dccex_pending = null;
          resolve(parsed.value);
        }
      };
    });
  }

  async function readCV(cv) {
    if (!connected) { Alert.alert('Not connected', 'Connect to a command station first.'); return null; }
    sendCommand(commands.readCV(cv));
    try {
      const value = await waitForResponse(cv);
      setCVResult(cv, value);
      return value;
    } catch (e) {
      Alert.alert('Read failed', e.message);
      return null;
    }
  }

  async function writeCV(cv, value) {
    if (!connected) { Alert.alert('Not connected', 'Connect to a command station first.'); return; }
    const validated = parseInt(value);
    if (isNaN(validated) || validated < 0 || validated > 255) {
      Alert.alert('Invalid value', 'CV values must be between 0 and 255.');
      return;
    }

    // Read before write
    const current = cvResults[cv] !== undefined ? cvResults[cv] : await readCV(cv);
    if (current === null) return;

    // Show diff and confirm
    Alert.alert(
      `Write CV${cv}`,
      `Current value: ${current}\nNew value: ${validated}\n\nProceed?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Write',
          onPress: async () => {
            const cmd = mode === MODE_PROG
              ? commands.writeCV(cv, validated)
              : commands.writeCVMain(loco.address, cv, validated);
            sendCommand(cmd);
            if (mode === MODE_PROG) {
              const result = await waitForResponse(cv).catch(() => null);
              if (result !== null) {
                setCVResult(cv, result);
                addCVHistory({ cv, oldValue: current, newValue: result, timestamp: new Date().toISOString() });
              }
            } else {
              setCVResult(cv, validated);
              addCVHistory({ cv, oldValue: current, newValue: validated, timestamp: new Date().toISOString() });
            }
          },
        },
      ]
    );
  }

  async function handleDetectDecoder() {
    const cv8 = await readCV(8);
    if (cv8 === null) return;
    const brand = MANUFACTURER_IDS[cv8] || `Unknown (ID ${cv8})`;
    updateLoco(loco.id, { cv8Brand: brand });
    Alert.alert('Decoder detected', `CV8 = ${cv8}\nBrand: ${brand}`);
  }

  async function handleScanAll() {
    if (!connected) { Alert.alert('Not connected'); return; }
    Alert.alert(
      'Scan all CVs',
      'This will read CV1–CV255 from the programming track. This may take several minutes. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Scan',
          onPress: async () => {
            setScanning(true);
            const snapshot = {};
            for (let cv = 1; cv <= 255; cv++) {
              setScanProgress(cv / 255);
              sendCommand(commands.readCV(cv));
              const value = await waitForResponse(cv, 3000).catch(() => -1);
              snapshot[cv] = value;
              setCVResult(cv, value);
            }
            setScanning(false);
            setScanProgress(0);
            saveSnapshot(loco.id, snapshot);
            Alert.alert('Scan complete', 'CV snapshot saved to roster entry.');
          },
        },
      ]
    );
  }

  function handleRestoreSnapshot(snapshot) {
    Alert.alert(
      'Restore snapshot',
      `Restore snapshot from ${new Date(snapshot.timestamp).toLocaleString()}?\n\nThis will overwrite current CV values on the decoder.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Restore',
          onPress: () => {
            Object.entries(snapshot.cvValues).forEach(([cv, value]) => {
              if (value >= 0) sendCommand(commands.writeCV(parseInt(cv), value));
            });
            Alert.alert('Restore sent', 'All CV write commands dispatched.');
          },
        },
      ]
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <Card style={styles.headerCard}>
        <Card.Content style={styles.headerContent}>
          <View>
            <Text variant="titleMedium" style={styles.locoName}>{loco.name}</Text>
            <Text style={styles.locoMeta}>Addr {loco.address} · {loco.cv8Brand || loco.decoderType || 'Unknown decoder'}</Text>
          </View>
          <Button compact onPress={handleDetectDecoder} disabled={!connected}>Detect decoder</Button>
        </Card.Content>
      </Card>

      {/* Mode toggle */}
      <SegmentedButtons
        value={mode}
        onValueChange={setMode}
        buttons={[
          { value: MODE_PROG, label: 'Programming track' },
          { value: MODE_MAIN, label: 'Main track (POM)' },
        ]}
        style={styles.modeToggle}
      />

      {/* Tabs */}
      <View style={styles.tabs}>
        {['quick', 'full', 'history', 'snapshot'].map((t) => (
          <Chip key={t} selected={tab === t} onPress={() => setTab(t)} style={styles.tabChip} compact>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </Chip>
        ))}
      </View>

      <ScrollView style={styles.scroll}>
        {/* Quick access CVs */}
        {tab === 'quick' && (
          <View style={styles.section}>
            {COMMON_CVS.map(({ cv, label }) => (
              <Card key={cv} style={styles.cvCard}>
                <Card.Content>
                  <View style={styles.cvRow}>
                    <View style={styles.cvLabel}>
                      <Text style={styles.cvNumber}>CV{cv}</Text>
                      <Text style={styles.cvName}>{label}</Text>
                    </View>
                    <Text style={styles.cvValue}>
                      {cvResults[cv] !== undefined ? cvResults[cv] : '—'}
                    </Text>
                  </View>
                  {/* CV29 bit breakdown */}
                  {cv === 29 && cvResults[29] !== undefined && (
                    <View style={styles.bitField}>
                      {CV29_BITS.map(({ bit, label }) => (
                        <Text key={bit} style={[styles.bitText, { color: (cvResults[29] >> bit) & 1 ? theme.colors.success : theme.colors.onSurfaceVariant }]}>
                          Bit {bit}: {label} = {(cvResults[29] >> bit) & 1}
                        </Text>
                      ))}
                    </View>
                  )}
                </Card.Content>
                <Card.Actions>
                  <Button compact onPress={() => readCV(cv)} disabled={!connected}>Read</Button>
                  <Button compact onPress={() => { setCvInput(String(cv)); setTab('full'); }} >Write</Button>
                </Card.Actions>
              </Card>
            ))}
          </View>
        )}

        {/* Full CV table */}
        {tab === 'full' && (
          <View style={styles.section}>
            <View style={styles.cvInputRow}>
              <TextInput
                label="CV (1–255)"
                value={cvInput}
                onChangeText={setCvInput}
                keyboardType="numeric"
                mode="outlined"
                style={styles.cvInputField}
              />
              <TextInput
                label="Value (0–255)"
                value={valueInput}
                onChangeText={setValueInput}
                keyboardType="numeric"
                mode="outlined"
                style={styles.cvInputField}
              />
            </View>
            <View style={styles.cvInputActions}>
              <Button mode="outlined" onPress={() => readCV(parseInt(cvInput))} disabled={!connected || !cvInput}>Read CV</Button>
              <Button mode="contained" onPress={() => writeCV(parseInt(cvInput), valueInput)} disabled={!connected || !cvInput || !valueInput}>Write CV</Button>
            </View>
            {cvInput && cvResults[parseInt(cvInput)] !== undefined && (
              <Text style={styles.currentValue}>Current value: {cvResults[parseInt(cvInput)]}</Text>
            )}
            <Divider style={styles.divider} />
            {Object.entries(cvResults).sort(([a], [b]) => a - b).map(([cv, val]) => (
              <View key={cv} style={styles.cvTableRow}>
                <Text style={styles.cvTableNum}>CV{cv}</Text>
                <Text style={styles.cvTableVal}>{val >= 0 ? val : 'N/A'}</Text>
              </View>
            ))}
          </View>
        )}

        {/* History */}
        {tab === 'history' && (
          <View style={styles.section}>
            {(loco.cvHistory || []).length === 0 ? (
              <Text style={styles.emptyText}>No CV changes recorded yet.</Text>
            ) : (
              (loco.cvHistory || []).map((entry, i) => (
                <View key={i} style={styles.historyRow}>
                  <Text style={styles.historyCV}>CV{entry.cv}</Text>
                  <Text style={styles.historyChange}>{entry.oldValue} → {entry.newValue}</Text>
                  <Text style={styles.historyTime}>{new Date(entry.timestamp).toLocaleString()}</Text>
                </View>
              ))
            )}
          </View>
        )}

        {/* Snapshots */}
        {tab === 'snapshot' && (
          <View style={styles.section}>
            {scanning && (
              <View style={styles.scanProgress}>
                <Text style={styles.scanText}>Scanning CVs... {Math.round(scanProgress * 255)}/255</Text>
                <ProgressBar progress={scanProgress} color={theme.colors.primary} />
              </View>
            )}
            <Button mode="contained" onPress={handleScanAll} disabled={!connected || scanning} style={styles.scanBtn}>
              Read all CVs (snapshot)
            </Button>
            {(loco.snapshots || []).length === 0 ? (
              <Text style={styles.emptyText}>No snapshots saved.</Text>
            ) : (
              (loco.snapshots || []).map((snap) => (
                <Card key={snap.id} style={styles.snapshotCard}>
                  <Card.Content>
                    <Text style={styles.snapshotDate}>{new Date(snap.timestamp).toLocaleString()}</Text>
                    <Text style={styles.snapshotCount}>{Object.keys(snap.cvValues).length} CVs stored</Text>
                  </Card.Content>
                  <Card.Actions>
                    <Button onPress={() => handleRestoreSnapshot(snap)}>Restore</Button>
                  </Card.Actions>
                </Card>
              ))
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: spacing.md },
  emptyText: { color: theme.colors.onSurfaceVariant, textAlign: 'center' },
  headerCard: { backgroundColor: theme.colors.surface, margin: spacing.md, marginBottom: spacing.sm },
  headerContent: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  locoName: { color: theme.colors.primary, fontWeight: '700' },
  locoMeta: { color: theme.colors.onSurfaceVariant, fontSize: 13 },
  modeToggle: { marginHorizontal: spacing.md, marginBottom: spacing.sm },
  tabs: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.md, marginBottom: spacing.sm },
  tabChip: { backgroundColor: theme.colors.surfaceVariant },
  scroll: { flex: 1 },
  section: { padding: spacing.md, gap: spacing.sm },
  cvCard: { backgroundColor: theme.colors.surface },
  cvRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cvLabel: { flex: 1 },
  cvNumber: { color: theme.colors.primary, fontWeight: '700', fontSize: 13 },
  cvName: { color: theme.colors.onSurface, fontSize: 14 },
  cvValue: { color: theme.colors.onSurface, fontWeight: '700', fontSize: 20, minWidth: 40, textAlign: 'right' },
  bitField: { marginTop: spacing.sm, gap: 2 },
  bitText: { fontSize: 12 },
  cvInputRow: { flexDirection: 'row', gap: spacing.sm },
  cvInputField: { flex: 1, backgroundColor: theme.colors.background },
  cvInputActions: { flexDirection: 'row', gap: spacing.sm, justifyContent: 'flex-end' },
  currentValue: { color: theme.colors.onSurfaceVariant, fontSize: 13 },
  divider: { marginVertical: spacing.md },
  cvTableRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: theme.colors.outline },
  cvTableNum: { color: theme.colors.onSurfaceVariant, fontSize: 13 },
  cvTableVal: { color: theme.colors.onSurface, fontWeight: '600' },
  historyRow: { paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: theme.colors.outline },
  historyCV: { color: theme.colors.primary, fontWeight: '700' },
  historyChange: { color: theme.colors.onSurface },
  historyTime: { color: theme.colors.onSurfaceVariant, fontSize: 12 },
  scanProgress: { gap: spacing.sm, marginBottom: spacing.md },
  scanText: { color: theme.colors.onSurface },
  scanBtn: { marginBottom: spacing.md },
  snapshotCard: { backgroundColor: theme.colors.surface },
  snapshotDate: { color: theme.colors.onSurface, fontWeight: '600' },
  snapshotCount: { color: theme.colors.onSurfaceVariant, fontSize: 13 },
});
