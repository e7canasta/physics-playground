import Matter from 'matter-js';
import { TurnConfig, TurnState, TurnActions } from './turn';
import { ScoringConfig } from './scoring';

export type ShapeType = 'block' | 'ball' | 'heavy-block' | 'line';

export interface Location {
  x: number;
  y: number;
}

export type LocationInput = [number, number] | string | Location;

export interface AddParams {
  shape: ShapeType;
  location: LocationInput;
  size?: number;
  rotation?: number;
  friction?: number;
  restitution?: number;
  mass?: number;
  weight?: number;
  delay?: number;
  static?: boolean;
  isStatic?: boolean;
  velocity?: [number, number];
  angle?: number;
  color?: string;
}

export interface GameAction {
  type: 'add';
  params: AddParams;
  delay: number;
  previewBody?: Matter.Body;
}

export interface DelayedEvent {
  delay: number; // Milliseconds
  action: () => void;
  executed: boolean;
}

export type LevelSetupFunction = (
  World: typeof Matter.World,
  Bodies: typeof Matter.Bodies,
  world: Matter.World,
  addEvent?: (delay: number, action: () => void) => void,
  engine?: Matter.Engine
) => { ball: Matter.Body; goal: Matter.Body };

export interface Level {
  id: number;
  title: string;
  difficulty: 1 | 2 | 3 | 4;
  desc: string;
  hint: string;
  stars: [number, number]; // [3-star threshold, 2-star threshold]
  solution: string;
  setup: LevelSetupFunction;

  // Turn-based system (optional, for new gameplay modes)
  turnConfig?: TurnConfig;

  // Scoring system (optional, defaults to legacy star system)
  scoring?: ScoringConfig;
}

export interface GameState extends TurnActions {
  // Simulation state
  isPlaying: boolean;
  isFinished: boolean;
  time: number;
  startTime: number;

  // View state
  currentView: 'menu' | 'game' | 'sandbox';

  // Level state
  currentLevelId: number | null;
  pendingLevelId: number | null; // Level to load once engine is ready
  plannedActions: GameAction[];

  // Physics references (not serializable)
  engine: Matter.Engine | null;
  currentBall: Matter.Body | null;
  winCondition: (() => boolean) | null;
  eventQueue: DelayedEvent[];

  // Turn-based system state (Phase 1)
  turnState: TurnState;

  // Progress (persisted to localStorage)
  progress: {
    unlockedIndex: number;
    stars: Record<number, number>; // Legacy star counts
    scores?: Record<number, number>; // New: best score per level
    ranks?: Record<number, string>; // New: best rank per level
  };

  // Actions
  setEngine: (engine: Matter.Engine) => void;
  setCurrentView: (view: 'menu' | 'game' | 'sandbox') => void;
  selectLevel: (levelId: number) => void; // Set pending level and switch to game view
  loadLevel: (levelId: number, level: Level) => void;
  addAction: (action: GameAction) => void;
  removeAction: (index: number) => void;
  runSimulation: () => void;
  reset: () => void;
  clearAll: () => void;
  endGame: (success: boolean) => void;
  updateTime: (time: number) => void;

  // Turn actions inherited from TurnActions
}

export interface Progress {
  unlockedIndex: number;
  stars: Record<number, number>;
}
