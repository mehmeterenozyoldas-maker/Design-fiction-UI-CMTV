
export interface Prediction {
  className: string;
  probability: number;
}

export interface AppState {
  isLoading: boolean;
  isModelLoaded: boolean;
  error: string | null;
  currentPrediction: Prediction | null;
  distortionOverride: number;
  noiseOverride: number;
  isFrozen: boolean;
  freezeExpiry: number;
  isLockFeatureEnabled: boolean;
  systemLogs: string[];
  scanSpeed: number;
  scanIntensity: number;
  bioMode: boolean; // Renamed from chaosMode for Option 3
}

export enum EffectType {
  NEUTRAL = 'Neutral',
  DISTORT = 'Distort',
  NOISE = 'Noise',
  UNKNOWN = 'Unknown'
}

// Configuration constants
export const GRID_WIDTH = 160;
export const GRID_HEIGHT = 120;
export const PARTICLE_SIZE = 0.8;