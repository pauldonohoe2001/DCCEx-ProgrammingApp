// CV8 manufacturer IDs
export const MANUFACTURER_IDS = {
  105: 'Soundtraxx (MC1)',
  129: 'Digitrax',
  151: 'ESU',
  153: 'TCS',
};

// Common CVs shown in the quick-access panel
export const COMMON_CVS = [
  { cv: 1,  label: 'Short Address',         min: 1,   max: 127 },
  { cv: 2,  label: 'Start Voltage',         min: 0,   max: 255 },
  { cv: 3,  label: 'Acceleration Rate',     min: 0,   max: 255 },
  { cv: 4,  label: 'Deceleration Rate',     min: 0,   max: 255 },
  { cv: 5,  label: 'Max Voltage',           min: 0,   max: 255 },
  { cv: 6,  label: 'Mid Voltage',           min: 0,   max: 255 },
  { cv: 17, label: 'Long Address (High)',   min: 192, max: 231 },
  { cv: 18, label: 'Long Address (Low)',    min: 0,   max: 255 },
  { cv: 29, label: 'Configuration Register',min: 0,   max: 255 },
];

// CV29 bit-field breakdown
export const CV29_BITS = [
  { bit: 0, label: 'Direction (1=reversed)' },
  { bit: 1, label: 'Speed steps (1=128-step)' },
  { bit: 2, label: 'Power source (1=AC)' },
  { bit: 3, label: 'Bi-directional comms' },
  { bit: 4, label: 'Speed table (1=use CV25)' },
  { bit: 5, label: 'Address (1=long/4-digit)' },
];

// Per-brand CV templates — default recommended values
export const DECODER_TEMPLATES = {
  'Soundtraxx (MC1)': {
    description: 'Soundtraxx MC1 — Graham Farish factory-fitted decoder',
    cvs: {
      1:  { defaultValue: 3,   note: 'Factory default short address' },
      2:  { defaultValue: 0,   note: 'Start voltage' },
      3:  { defaultValue: 0,   note: 'Acceleration' },
      4:  { defaultValue: 0,   note: 'Deceleration' },
      29: { defaultValue: 2,   note: '128-step, short address' },
    },
  },
  'Digitrax': {
    description: 'Digitrax decoder defaults',
    cvs: {
      1:  { defaultValue: 3,   note: 'Factory default short address' },
      2:  { defaultValue: 0,   note: 'Start voltage' },
      3:  { defaultValue: 0,   note: 'Acceleration' },
      4:  { defaultValue: 0,   note: 'Deceleration' },
      29: { defaultValue: 2,   note: '128-step, short address' },
    },
  },
  'ESU': {
    description: 'ESU LokSound / LokPilot defaults',
    cvs: {
      1:  { defaultValue: 3,   note: 'Factory default short address' },
      2:  { defaultValue: 0,   note: 'Start voltage' },
      3:  { defaultValue: 2,   note: 'Acceleration' },
      4:  { defaultValue: 2,   note: 'Deceleration' },
      29: { defaultValue: 2,   note: '128-step, short address' },
    },
  },
  'TCS': {
    description: 'Train Control Systems defaults',
    cvs: {
      1:  { defaultValue: 3,   note: 'Factory default short address' },
      2:  { defaultValue: 0,   note: 'Start voltage' },
      3:  { defaultValue: 0,   note: 'Acceleration' },
      4:  { defaultValue: 0,   note: 'Deceleration' },
      29: { defaultValue: 2,   note: '128-step, short address' },
    },
  },
};
