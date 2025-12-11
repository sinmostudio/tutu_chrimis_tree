export type AppMode = 'CHAOS' | 'FORMED';

export interface HandState {
  detected: boolean;
  isOpen: boolean; // Open = Unleash (Chaos), Closed = Form Tree
  position: { x: number; y: number }; // Normalized -1 to 1
}

export interface TreeState {
  mode: AppMode;
  progress: number; // 0 to 1 interpolation factor
  hand: HandState;
  setHandState: (detected: boolean, isOpen: boolean, x: number, y: number) => void;
  toggleMode: () => void;
}
