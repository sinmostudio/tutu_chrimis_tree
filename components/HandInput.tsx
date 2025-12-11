import React, { useEffect, useRef, useState } from 'react';
import { useStore } from '../store';

// We access the global FilesetResolver/HandLandmarker injected via CDN
declare global {
  interface Window {
    FilesetResolver: any;
    HandLandmarker: any;
  }
}

export const HandInput: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [loaded, setLoaded] = useState(false);
  const setHandState = useStore((state) => state.setHandState);
  const handLandmarkerRef = useRef<any>(null);
  const requestRef = useRef<number>(0);

  useEffect(() => {
    const initMediaPipe = async () => {
      try {
        const vision = await window.FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm"
        );
        
        handLandmarkerRef.current = await window.HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numHands: 1
        });
        setLoaded(true);
        startWebcam();
      } catch (e) {
        console.error("Failed to initialize MediaPipe", e);
      }
    };
    
    initMediaPipe();
    
    return () => {
        if(videoRef.current && videoRef.current.srcObject) {
             const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
             tracks.forEach(track => track.stop());
        }
        cancelAnimationFrame(requestRef.current);
    }
  }, []);

  const startWebcam = async () => {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { width: 640, height: 480, facingMode: "user" } 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.addEventListener("loadeddata", predictWebcam);
      }
    }
  };

  const predictWebcam = () => {
    if (!handLandmarkerRef.current || !videoRef.current) return;

    const startTimeMs = performance.now();
    if (videoRef.current.currentTime > 0) {
        const result = handLandmarkerRef.current.detectForVideo(videoRef.current, startTimeMs);
        
        if (result.landmarks && result.landmarks.length > 0) {
            const landmarks = result.landmarks[0];
            
            // 1. Detect Position (use Wrist - index 0)
            // Normalizing x: 0 is left, 1 is right. We want -1 to 1. 
            // Note: Webcam is mirrored usually, so we flip X.
            const x = (1 - landmarks[0].x) * 2 - 1;
            const y = -(landmarks[0].y * 2 - 1); // Flip Y so up is up

            // 2. Detect Open/Close
            // Simple heuristic: Distance between Wrist (0) and Middle Finger Tip (12)
            // vs Distance between Wrist (0) and Middle Finger PIP (10)
            const wrist = landmarks[0];
            const tip = landmarks[12];
            const pip = landmarks[9]; // MCP/PIP area
            
            const distTip = Math.sqrt(Math.pow(tip.x - wrist.x, 2) + Math.pow(tip.y - wrist.y, 2));
            const distPip = Math.sqrt(Math.pow(pip.x - wrist.x, 2) + Math.pow(pip.y - wrist.y, 2));
            
            // If tip is significantly further than pip, hand is likely open
            const isOpen = distTip > distPip * 1.5;

            setHandState(true, isOpen, x, y);
        } else {
            // No hand detected, maintain last known or reset?
            // Let's reset detection but keep position to avoid camera snapping
            setHandState(false, false, 0, 0); 
        }
    }
    requestRef.current = requestAnimationFrame(predictWebcam);
  };

  return (
    <div className="absolute top-4 left-4 z-50 pointer-events-none">
      <div className={`relative overflow-hidden rounded-lg border-2 ${loaded ? 'border-emerald-500' : 'border-red-500'} shadow-[0_0_20px_rgba(0,255,100,0.3)] w-32 h-24 bg-black/50`}>
        <video 
          ref={videoRef} 
          autoPlay 
          playsInline 
          muted
          className="w-full h-full object-cover opacity-50 transform scale-x-[-1]" 
        />
        <div className="absolute bottom-1 left-1 text-[10px] text-white font-mono">
            {loaded ? "VISION ACTIVE" : "LOADING..."}
        </div>
      </div>
      <div className="mt-2 text-white font-serif text-sm bg-black/40 p-2 rounded backdrop-blur-md">
        <p className="text-yellow-400">Controls:</p>
        <p>Open Hand: <span className="text-red-400">Chaos</span></p>
        <p>Closed Hand: <span className="text-emerald-400">Form Tree</span></p>
        <p>Move Hand: Perspective</p>
      </div>
    </div>
  );
};
