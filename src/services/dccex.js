// DCC EX TCP socket service
// Connects to DCC EX WiFi module (ESP8266/ESP32) on port 2560

import TcpSocket from 'react-native-tcp-socket';

let client = null;
let onDataCallback = null;
let onConnectCallback = null;
let onErrorCallback = null;
let onCloseCallback = null;
let reconnectTimer = null;
let currentHost = null;
let currentPort = null;
let buffer = '';

export function connect(host, port, { onData, onConnect, onError, onClose } = {}) {
  onDataCallback = onData;
  onConnectCallback = onConnect;
  onErrorCallback = onError;
  onCloseCallback = onClose;
  currentHost = host;
  currentPort = port;
  _connect();
}

function _connect() {
  if (client) {
    try { client.destroy(); } catch (_) {}
    client = null;
  }

  client = TcpSocket.createConnection({ host: currentHost, port: currentPort }, () => {
    clearTimeout(reconnectTimer);
    buffer = '';
    onConnectCallback?.();
  });

  client.on('data', (data) => {
    buffer += data.toString();
    const lines = buffer.split('\n');
    buffer = lines.pop(); // keep incomplete line
    lines.forEach((line) => {
      const trimmed = line.trim();
      if (trimmed) onDataCallback?.(trimmed);
    });
  });

  client.on('error', (err) => {
    onErrorCallback?.(err.message);
    scheduleReconnect();
  });

  client.on('close', () => {
    onCloseCallback?.();
    scheduleReconnect();
  });
}

function scheduleReconnect() {
  clearTimeout(reconnectTimer);
  reconnectTimer = setTimeout(() => {
    if (currentHost) _connect();
  }, 3000);
}

export function disconnect() {
  clearTimeout(reconnectTimer);
  currentHost = null;
  currentPort = null;
  if (client) {
    try { client.destroy(); } catch (_) {}
    client = null;
  }
}

export function sendCommand(cmd) {
  if (!client) return false;
  try {
    client.write(cmd + '\n');
    return true;
  } catch (err) {
    onErrorCallback?.(err.message);
    return false;
  }
}

// --- DCC EX command builders ---

export const commands = {
  // CV read on programming track: <R CV CALLBACK CALLBACKSUB>
  readCV: (cv) => `<R ${cv} 1 1>`,

  // CV write on programming track: <W CV VALUE CALLBACK CALLBACKSUB>
  writeCV: (cv, value) => `<W ${cv} ${value} 1 1>`,

  // CV write on main track (POM): <w CAB CV VALUE>
  writeCVMain: (cab, cv, value) => `<w ${cab} ${cv} ${value}>`,

  // Turnout throw/close: <T ID THROW>
  throwTurnout: (id) => `<T ${id} 1>`,
  closeTurnout: (id) => `<T ${id} 0>`,

  // Define turnout: <T ID ADDR SUBADDR>
  defineTurnout: (id, addr, subAddr) => `<T ${id} ${addr} ${subAddr}>`,

  // Power
  powerOn: () => `<1>`,
  powerOff: () => `<0>`,
};

// Parse a DCC EX response line into { type, cv, value, ... }
export function parseResponse(line) {
  // CV read/write result: <r CALLBACKNUM|CALLBACKSUB|CV VALUE>
  const cvResult = line.match(/^<r\s+\d+\|\d+\|(\d+)\s+(-?\d+)>$/);
  if (cvResult) {
    return { type: 'cv_result', cv: parseInt(cvResult[1]), value: parseInt(cvResult[2]) };
  }

  // Turnout state: <H ID THROWN>
  const turnout = line.match(/^<H\s+(\d+)\s+(\d+)>$/);
  if (turnout) {
    return { type: 'turnout', id: parseInt(turnout[1]), thrown: turnout[2] === '1' };
  }

  // Power state: <p ONOFF>
  const power = line.match(/^<p(\d)>$/);
  if (power) {
    return { type: 'power', on: power[1] === '1' };
  }

  return { type: 'raw', line };
}
