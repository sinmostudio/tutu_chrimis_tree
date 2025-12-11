import { create } from 'zustand';
import { TreeState } from './types';
import * as THREE from 'three';

export const useStore = create<TreeState>((set, get) => ({
  mode: 'FORMED',
  progress: 1, // 1 = Formed, 0 = Chaos
  hand: {
    detected: false,
    isOpen: false,
    position: { x: 0, y: 0 },
  },
  setHandState: (detected, isOpen, x, y) => {
    set((state) => {
      // Smooth dampening for hand position could go here, but doing raw for responsiveness
      // Logic: If hand is open, we go towards Chaos (progress 0). If closed, Formed (progress 1).
      
      const targetProgress = isOpen ? 0 : 1;
      const currentProgress = state.progress;
      
      // Simple lerp for state transition smoothness
      const newProgress = THREE.MathUtils.lerp(currentProgress, targetProgress, 0.05);

      return {
        hand: { detected, isOpen, position: { x, y } },
        progress: newProgress,
        mode: newProgress < 0.5 ? 'CHAOS' : 'FORMED'
      };
    });
  },
  toggleMode: () => set((state) => ({ 
    mode: state.mode === 'FORMED' ? 'CHAOS' : 'FORMED',
    progress: state.mode === 'FORMED' ? 0 : 1 
  })),
}));
