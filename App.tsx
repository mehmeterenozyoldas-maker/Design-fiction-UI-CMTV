import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { loadModel, predict, isModelLoaded } from './services/machineLearning';
import GlitchParticles from './components/GlitchParticles';
import UI from './components/UI';
import { AppState } from './types';

// Camera Rig: Organic "Breathing" movement
const CameraRig: React.FC<{ distortion: number; bioMode: boolean }> = ({ distortion, bioMode }) => {
  const { camera } = useThree();
  const basePos = useRef(new THREE.Vector3(0, 0, 120));
  
  useFrame(({ clock }) => {
    if (camera instanceof THREE.PerspectiveCamera) {
      const time = clock.elapsedTime;

      // BIOMECHANICAL HALLUCINATION PHYSICS
      if (bioMode) {
          // Deep, slow, organic breathing zoom
          const breathe = Math.sin(time * 0.5) * 10;
          camera.fov = 50 + breathe + (distortion * 0.2);

          // "Floating in fluid" movement
          camera.position.x = basePos.current.x + Math.sin(time * 0.3) * 5;
          camera.position.y = basePos.current.y + Math.cos(time * 0.4) * 5;
          camera.rotation.z = Math.sin(time * 0.2) * 0.05; // Slight tilt
          
      } else {
          // Standard Reactive FOV
          const targetFov = 45 + (distortion * 0.6);
          camera.fov += (targetFov - camera.fov) * 0.05;
          camera.position.lerp(basePos.current, 0.1);
          camera.rotation.z *= 0.9;
      }
      
      camera.updateProjectionMatrix();
    }
  });
  return null;
};

const LOG_MESSAGES = [
  "DETECTING ORGANIC MATTER...",
  "MITOSIS_RATE: 400%",
  "SYNAPSE MISFIRE DETECTED",
  "ASSIMILATING HOST...",
  "DNA HELIX FRACTURE",
  "GROWTH_HORMONES: CRITICAL",
  "CALCULATING SOUL DENSITY...",
  "FLESH_RENDERING_INITIATED",
  "SPORE_COUNT_INCREASING",
  "BIOMASS_INDEX: UNSTABLE",
  "TRYING TO SCREAM...",
  "EYES DETECTED: 0",
  "EYES DETECTED: 2",
  "EYES DETECTED: 500",
  "DECAY_RATE: ACCELERATING"
];

const App: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const requestRef = useRef<number>(0);
  
  const [appState, setAppState] = useState<AppState>({
    isLoading: true,
    isModelLoaded: false,
    error: null,
    currentPrediction: null,
    distortionOverride: 0,
    noiseOverride: 0,
    isFrozen: false,
    freezeExpiry: 0,
    isLockFeatureEnabled: true,
    systemLogs: [],
    scanSpeed: 0.3,
    scanIntensity: 0.15,
    bioMode: false
  });

  // Log Generation for Bio Mode
  useEffect(() => {
    if (!appState.bioMode) {
        setAppState(prev => ({ ...prev, systemLogs: [] }));
        return;
    }

    const interval = setInterval(() => {
        const msg = LOG_MESSAGES[Math.floor(Math.random() * LOG_MESSAGES.length)];
        setAppState(prev => {
            const newLogs = [...prev.systemLogs, `> ${msg}`];
            if (newLogs.length > 6) newLogs.shift();
            return { ...prev, systemLogs: newLogs };
        });
    }, 800); // Fast, frantic updates

    return () => clearInterval(interval);
  }, [appState.bioMode]);

  // Initialize Webcam
  useEffect(() => {
    const startWebcam = async () => {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ 
            video: { width: 640, height: 480, frameRate: 30 }, 
            audio: false 
          });
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.onloadedmetadata = () => {
              videoRef.current?.play();
            };
          }
        } catch (err) {
          console.error("Error accessing webcam:", err);
          setAppState(prev => ({ ...prev, error: "Camera access denied." }));
        }
      }
    };
    startWebcam();
  }, []);

  // Auto-load Model on Mount
  useEffect(() => {
    const initModel = async () => {
      try {
        await new Promise(resolve => setTimeout(resolve, 500));
        await loadModel();
        setAppState(prev => ({ ...prev, isLoading: false, isModelLoaded: true }));
      } catch (err: any) {
        console.error(err);
        setAppState(prev => ({ 
          ...prev, 
          isLoading: false, 
          isModelLoaded: false,
          error: err.message || "Failed to load Model." 
        }));
      }
    };
    initModel();
  }, []);

  // Handle Prediction Loop
  const animatePrediction = useCallback(async () => {
    const now = Date.now();

    setAppState(prevState => {
      // 1. If currently frozen
      if (prevState.isFrozen) {
        if (now < prevState.freezeExpiry) {
          return prevState;
        } else {
          return { ...prevState, isFrozen: false, freezeExpiry: 0 };
        }
      }
      return prevState;
    });
    
    if (isModelLoaded() && videoRef.current && videoRef.current.readyState === 4) {
       try {
          const predictions = await predict(videoRef.current);
          
          if (predictions.length > 0) {
            const best = predictions[0];
            
            setAppState(prev => {
              const now = Date.now();
              
              // 1. Check Freeze Expiry
              if (prev.isFrozen) {
                if (now < prev.freezeExpiry) return prev;
                return { ...prev, isFrozen: false, freezeExpiry: 0 };
              }

              // --- SMOOTHING LOGIC ---
              const prevProb = prev.currentPrediction?.probability || 0;
              const targetProb = best.probability;
              const lerpFactor = 0.15; 
              
              const smoothedProb = prevProb + (targetProb - prevProb) * lerpFactor;
              
              const smoothedPrediction = {
                className: best.className,
                probability: smoothedProb
              };
              // -----------------------

              // 2. Check Lock Trigger (Use smoothed probability)
              if (prev.isLockFeatureEnabled && !prev.bioMode) {
                if (smoothedPrediction.probability > 0.85) {
                  return {
                    ...prev,
                    currentPrediction: smoothedPrediction,
                    isFrozen: true,
                    freezeExpiry: now + 30000
                  };
                }
              }

              return { ...prev, currentPrediction: smoothedPrediction };
            });
          }
       } catch(e) {
         console.error(e);
       }
    }

    setTimeout(() => {
        requestRef.current = requestAnimationFrame(animatePrediction);
    }, 100);
    
  }, []);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(animatePrediction);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [animatePrediction]);

  const handleParameterChange = (key: 'distortion' | 'noise' | 'scanSpeed' | 'scanIntensity', value: number) => {
    setAppState(prev => ({
      ...prev,
      [key === 'distortion' ? 'distortionOverride' : 
       key === 'noise' ? 'noiseOverride' :
       key]: value
    }));
  };

  const toggleLockFeature = () => {
    setAppState(prev => ({
        ...prev,
        isLockFeatureEnabled: !prev.isLockFeatureEnabled,
        isFrozen: !prev.isLockFeatureEnabled ? false : prev.isFrozen,
        freezeExpiry: !prev.isLockFeatureEnabled ? 0 : prev.freezeExpiry
    }));
  };

  const toggleBioMode = () => {
    setAppState(prev => ({
        ...prev,
        bioMode: !prev.bioMode,
        // Reset some physics when toggling off
        distortionOverride: !prev.bioMode ? 25 : 0, 
        noiseOverride: !prev.bioMode ? 10 : 0
    }));
  };

  return (
    <div className="w-full h-screen bg-[#050a05] relative overflow-hidden">
      
      {/* Hidden Video Element for Logic */}
      <video 
        ref={videoRef} 
        className="absolute opacity-0 pointer-events-none" 
        width="640" 
        height="480"
        playsInline
        muted
      />

      {/* React Three Fiber Canvas */}
      <div className="absolute inset-0 z-0">
        <Canvas
          camera={{ position: [0, 0, 120], fov: 45, near: 1, far: 10000 }}
          dpr={window.devicePixelRatio}
          gl={{ antialias: false, alpha: false }}
        >
          <color attach="background" args={['#050a05']} />
          
          <CameraRig distortion={appState.distortionOverride} bioMode={appState.bioMode} />

          <GlitchParticles 
            videoRef={videoRef} 
            prediction={appState.currentPrediction} 
            distortionOverride={appState.distortionOverride}
            noiseOverride={appState.noiseOverride}
            scanSpeed={appState.scanSpeed}
            scanIntensity={appState.scanIntensity}
            isFrozen={appState.isFrozen}
            bioMode={appState.bioMode}
          />
          
          <OrbitControls 
            enableDamping 
            dampingFactor={0.1} 
            rotateSpeed={0.5}
            zoomSpeed={0.5}
            enablePan={false}
          />
        </Canvas>
      </div>

      {/* UI Overlay */}
      <UI 
        appState={appState} 
        onParameterChange={handleParameterChange}
        toggleLockFeature={toggleLockFeature}
        toggleChaosMode={toggleBioMode}
      />
    </div>
  );
};

export default App;