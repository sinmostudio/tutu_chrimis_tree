import React from 'react';
import { Canvas } from '@react-three/fiber';
import { Experience } from './components/Experience';
import { HandInput } from './components/HandInput';
import { useStore } from './store';

const UIOverlay = () => {
  const mode = useStore(state => state.mode);
  
  return (
    <div className="absolute inset-0 pointer-events-none z-10 flex flex-col justify-between p-8">
      <header className="flex justify-between items-start">
         <div className="bg-black/40 backdrop-blur-md p-4 rounded-lg border border-yellow-500/30">
            <h1 className="text-4xl font-serif text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 to-yellow-600 drop-shadow-md">
                Grand Luxury
            </h1>
            <p className="text-emerald-300 font-light tracking-widest text-sm mt-1 uppercase">
                Interactive Christmas Experience
            </p>
         </div>
      </header>
      
      <footer className="text-center">
        <div className="inline-block bg-black/60 backdrop-blur-lg px-8 py-4 rounded-full border border-emerald-500/50">
             <span className={`text-2xl font-serif tracking-widest transition-colors duration-500 ${mode === 'CHAOS' ? 'text-red-500 animate-pulse' : 'text-emerald-400'}`}>
                {mode === 'CHAOS' ? 'UNLEASHED' : 'FORMED'}
             </span>
        </div>
      </footer>
    </div>
  );
}

function App() {
  return (
    <div className="w-full h-screen bg-black overflow-hidden relative">
      <HandInput />
      <UIOverlay />
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0, 4, 20], fov: 45 }}
        gl={{ antialias: false, toneMappingExposure: 1.5 }}
      >
        <Experience />
      </Canvas>
    </div>
  );
}

export default App;
