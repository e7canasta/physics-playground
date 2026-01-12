export const CONFIG = {
  width: 1000,
  height: 750,
  gridWidth: 20,
  gridHeight: 15,
  colors: {
    background: '#ffffff',
    wall: '#1a1a1a',
    ball: '#60a5fa',
    goal: '#4ade80',
    userShape: '#facc15',
  },
};

export const STORAGE_KEY = 'functiongemma_save_v1';

// Helper functions to convert grid units to pixels
export const pX = (units: number): number => (units * CONFIG.width) / CONFIG.gridWidth;
export const pY = (units: number): number => (units * CONFIG.height) / CONFIG.gridHeight;

// Matter.js stroke style for shapes
export const strokeStyle = {
  strokeStyle: '#000000',
  lineWidth: 3,
};
