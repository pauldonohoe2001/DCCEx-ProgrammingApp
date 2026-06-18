import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'dccex_state';

async function persist(partial) {
  try {
    const existing = await AsyncStorage.getItem(STORAGE_KEY);
    const current = existing ? JSON.parse(existing) : {};
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ ...current, ...partial }));
  } catch (_) {}
}

export const useStore = create((set, get) => ({
  // --- Connection ---
  connected: false,
  host: '',
  port: '2560',
  connectionError: null,

  setConnectionSettings: (host, port) => {
    set({ host, port });
    persist({ host, port });
  },
  setConnected: (connected) => set({ connected, connectionError: null }),
  setConnectionError: (msg) => set({ connectionError: msg, connected: false }),

  // --- Roster ---
  roster: [],   // [{ id, name, address, decoderType, notes, manufacturer, dateAdded }]

  addLoco: (loco) => {
    const entry = { ...loco, id: Date.now().toString(), dateAdded: new Date().toISOString(), snapshots: [] };
    const roster = [...get().roster, entry];
    set({ roster });
    persist({ roster });
  },
  updateLoco: (id, patch) => {
    const roster = get().roster.map((l) => (l.id === id ? { ...l, ...patch } : l));
    set({ roster });
    persist({ roster });
  },
  removeLoco: (id) => {
    const roster = get().roster.filter((l) => l.id !== id);
    set({ roster });
    persist({ roster });
  },

  // --- Active session ---
  activeLoco: null,
  setActiveLoco: (loco) => set({ activeLoco: loco, cvResults: {}, cvHistory: [] }),

  // --- CV values (current session) ---
  cvResults: {},   // { [cv]: value }
  setCVResult: (cv, value) => {
    set((s) => ({ cvResults: { ...s.cvResults, [cv]: value } }));
  },

  // --- CV history (per session) ---
  cvHistory: [],   // [{ cv, oldValue, newValue, timestamp }]
  addCVHistory: (entry) => {
    set((s) => ({ cvHistory: [entry, ...s.cvHistory].slice(0, 50) }));
    // also persist to loco's history
    const { activeLoco, roster } = get();
    if (!activeLoco) return;
    const updated = roster.map((l) => {
      if (l.id !== activeLoco.id) return l;
      const history = [entry, ...(l.cvHistory || [])].slice(0, 100);
      return { ...l, cvHistory: history };
    });
    set({ roster: updated });
    persist({ roster: updated });
  },

  // --- Snapshots ---
  saveSnapshot: (locoId, cvValues) => {
    const snapshot = {
      id: Date.now().toString(),
      timestamp: new Date().toISOString(),
      cvValues: { ...cvValues },
    };
    const roster = get().roster.map((l) => {
      if (l.id !== locoId) return l;
      return { ...l, snapshots: [snapshot, ...(l.snapshots || [])] };
    });
    set({ roster });
    persist({ roster });
    return snapshot;
  },

  // --- Turnouts ---
  turnouts: [],  // [{ id, name, address, subAddress, thrown }]

  addTurnout: (t) => {
    const entry = { ...t, id: Date.now().toString(), thrown: false };
    const turnouts = [...get().turnouts, entry];
    set({ turnouts });
    persist({ turnouts });
  },
  updateTurnout: (id, patch) => {
    const turnouts = get().turnouts.map((t) => (t.id === id ? { ...t, ...patch } : t));
    set({ turnouts });
    persist({ turnouts });
  },
  removeTurnout: (id) => {
    const turnouts = get().turnouts.filter((t) => t.id !== id);
    set({ turnouts });
    persist({ turnouts });
  },

  // --- Console log ---
  consoleLog: [],   // [{ direction, text, timestamp }]
  addConsoleEntry: (direction, text) => {
    set((s) => ({
      consoleLog: [{ direction, text, timestamp: new Date().toISOString() }, ...s.consoleLog].slice(0, 200),
    }));
  },
  clearConsole: () => set({ consoleLog: [] }),

  // --- Hydrate from AsyncStorage ---
  hydrate: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        set({
          host: saved.host || '',
          port: saved.port || '2560',
          roster: saved.roster || [],
          turnouts: saved.turnouts || [],
        });
      }
    } catch (_) {}
  },
}));
