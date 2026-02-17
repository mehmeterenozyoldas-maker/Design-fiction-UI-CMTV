import React, { useEffect, useState } from 'react';
import { AppState } from '../types';

interface UIProps {
  appState: AppState;
  onParameterChange: (key: 'distortion' | 'noise' | 'scanSpeed' | 'scanIntensity', value: number) => void;
  toggleLockFeature: () => void;
  toggleChaosMode: () => void;
}

const UI: React.FC<UIProps> = ({ appState, onParameterChange, toggleLockFeature, toggleChaosMode }) => {
  const [timeLeft, setTimeLeft] = useState(0);

  useEffect(() => {
    if (!appState.isFrozen) {
        setTimeLeft(0);
        return;
    }
    const interval = setInterval(() => {
        const remaining = Math.max(0, Math.ceil((appState.freezeExpiry - Date.now()) / 1000));
        setTimeLeft(remaining);
    }, 100);
    return () => clearInterval(interval);
  }, [appState.isFrozen, appState.freezeExpiry]);

  // Theme Config for Bio-Mode
  const theme = appState.bioMode ? {
      borderColor: "border-green-800",
      accentColor: "text-green-500",
      bgPanel: "bg-green-950/40",
      knob: "[&::-webkit-slider-thumb]:bg-green-400",
      headerFont: "font-bio",
      title: "BIO.GENESIS",
      status: "MUTATING"
  } : {
      borderColor: "border-white/20",
      accentColor: "text-cyan-400",
      bgPanel: "bg-black/60",
      knob: "[&::-webkit-slider-thumb]:bg-cyan-500",
      headerFont: "font-mono",
      title: "NEURO.SYS",
      status: "NOMINAL"
  };

  return (
    <div className="absolute inset-0 pointer-events-none z-50 flex flex-col justify-between p-4 sm:p-8 h-full font-mono">
      
      {/* --- HEADER --- */}
      <div className="flex justify-between items-start pointer-events-auto">
        <div className="relative">
            <h1 className={`text-2xl sm:text-4xl font-bold tracking-tighter ${theme.headerFont} ${appState.bioMode ? 'text-green-500 animate-bio-pulse' : 'text-white'}`}>
                {theme.title}
            </h1>
            <div className={`text-[10px] sm:text-xs mt-1 ${theme.accentColor}`}>
                HOST_ID: {Math.floor(Math.random()*999)} // STATUS: {theme.status}
            </div>
            
            {/* Bio Logs Container */}
            {appState.bioMode && (
                <div className="mt-4 w-64 h-32 overflow-hidden border-l-2 border-green-800 bg-black/50 p-2 text-[10px] text-green-600 font-mono leading-tight opacity-80">
                    {appState.systemLogs.map((log, i) => (
                        <div key={i} className="mb-1 opacity-80 hover:opacity-100">{log}</div>
                    ))}
                </div>
            )}
        </div>

        <div className="flex flex-col items-end gap-2">
             <div className={`flex items-center gap-2 px-3 py-1 border ${theme.borderColor} bg-black/50`}>
                <div className={`w-2 h-2 ${appState.isModelLoaded ? 'bg-green-500' : 'bg-red-500 animate-ping'}`} />
                <span className="text-[10px] sm:text-xs tracking-widest text-white/80">
                    {appState.isLoading ? 'INCUBATING...' : 'SYMBIOSIS_ACTIVE'}
                </span>
            </div>
        </div>
      </div>

      {/* --- CENTER DETECTION HUD --- */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none flex flex-col items-center w-full px-4">
        {appState.currentPrediction && (
            <div className={`transition-all duration-1000 transform ${appState.bioMode ? 'scale-110' : ''}`}>
                <div className={`
                    backdrop-blur-sm border-2 px-6 py-4 flex flex-col items-center gap-2
                    ${appState.bioMode ? 'border-green-600 bg-green-900/10 rounded-full' : 'border-cyan-500/30 bg-black/40'}
                `}>
                    <span className={`text-2xl sm:text-4xl font-bold uppercase tracking-widest ${appState.bioMode ? 'text-green-400 font-bio' : 'text-white'}`}>
                        {appState.currentPrediction.className}
                    </span>
                    
                    {/* Raw Data Bars */}
                    <div className="w-32 sm:w-48 h-2 bg-black border border-gray-800 relative overflow-hidden">
                        <div 
                            className={`h-full absolute top-0 left-0 transition-all duration-100 ${appState.bioMode ? 'bg-purple-600' : 'bg-cyan-500'}`}
                            style={{ width: `${(appState.currentPrediction.probability * 100)}%` }}
                        />
                    </div>
                    
                    <span className="text-[10px] sm:text-xs text-white/50 font-mono tracking-[0.2em]">
                        {appState.bioMode ? 'ASSIMILATION' : 'CONFIDENCE'}: {(appState.currentPrediction.probability * 100).toFixed(1)}%
                    </span>
                </div>
            </div>
        )}
      </div>

      {/* --- CONTROL TERMINAL --- */}
      <div className="pointer-events-auto w-full max-w-4xl mx-auto flex flex-col gap-4">
        
        {/* Bio Toggle */}
        <div className="flex justify-center">
             <button 
                onClick={toggleChaosMode}
                className={`
                    px-6 sm:px-8 py-2 sm:py-3 text-sm sm:text-base uppercase tracking-widest font-bold border-2 transition-all duration-500
                    ${appState.bioMode 
                        ? 'bg-green-900/80 text-green-100 border-green-500 shadow-[0_0_50px_rgba(0,255,0,0.2)] font-bio tracking-widest' 
                        : 'bg-black text-white border-white/20 hover:bg-white/10'
                    }
                `}
             >
                {appState.bioMode ? 'PURGE TOXINS' : 'INJECT MUTAGEN'}
             </button>
        </div>

        <div className={`${theme.bgPanel} backdrop-blur-md border ${theme.borderColor} p-4 sm:p-6 shadow-2xl relative overflow-hidden transition-colors duration-500`}>
            
            <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-8">
                
                {/* Parameter: Mutation (Distortion) */}
                <div className="space-y-2 sm:space-y-3">
                    <div className={`text-[10px] sm:text-xs font-bold uppercase ${theme.accentColor} flex justify-between`}>
                        <span>{appState.bioMode ? 'Mutation_Rate' : 'Distortion'}</span>
                        <span>[{appState.distortionOverride.toFixed(1)}]</span>
                    </div>
                    <input 
                        type="range" min="0" max="50" step="0.1"
                        value={appState.distortionOverride}
                        onChange={(e) => onParameterChange('distortion', parseFloat(e.target.value))}
                        className={`w-full h-2 rounded-none appearance-none cursor-pointer bg-black/50 border border-white/10
                            [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 
                            ${theme.knob}
                        `}
                    />
                </div>

                {/* Parameter: Decay (Noise) */}
                <div className="space-y-2 sm:space-y-3">
                     <div className={`text-[10px] sm:text-xs font-bold uppercase ${theme.accentColor} flex justify-between`}>
                        <span>{appState.bioMode ? 'Cell_Decay' : 'Noise'}</span>
                        <span>[{appState.noiseOverride.toFixed(1)}]</span>
                    </div>
                    <input 
                        type="range" min="0" max="15" step="0.1"
                        value={appState.noiseOverride}
                        onChange={(e) => onParameterChange('noise', parseFloat(e.target.value))}
                        className={`w-full h-2 rounded-none appearance-none cursor-pointer bg-black/50 border border-white/10
                            [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 
                            ${theme.knob}
                        `}
                    />
                </div>

                 {/* Parameter: Metabolism (Speed) */}
                 <div className="space-y-2 sm:space-y-3">
                     <div className={`text-[10px] sm:text-xs font-bold uppercase ${theme.accentColor} flex justify-between`}>
                        <span>{appState.bioMode ? 'Metabolism' : 'Speed'}</span>
                        <span>[{appState.scanSpeed.toFixed(2)}]</span>
                    </div>
                    <input 
                        type="range" min="0" max="2.0" step="0.05"
                        value={appState.scanSpeed}
                        onChange={(e) => onParameterChange('scanSpeed', parseFloat(e.target.value))}
                        className={`w-full h-2 rounded-none appearance-none cursor-pointer bg-black/50 border border-white/10
                            [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 
                            ${theme.knob}
                        `}
                    />
                </div>

                {/* Parameter: Spores (Intensity) */}
                <div className="space-y-2 sm:space-y-3">
                     <div className={`text-[10px] sm:text-xs font-bold uppercase ${theme.accentColor} flex justify-between`}>
                        <span>{appState.bioMode ? 'Spore_Density' : 'Intensity'}</span>
                        <span>[{appState.scanIntensity.toFixed(2)}]</span>
                    </div>
                    <input 
                        type="range" min="0" max="1.0" step="0.05"
                        value={appState.scanIntensity}
                        onChange={(e) => onParameterChange('scanIntensity', parseFloat(e.target.value))}
                        className={`w-full h-2 rounded-none appearance-none cursor-pointer bg-black/50 border border-white/10
                            [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 
                            ${theme.knob}
                        `}
                    />
                </div>

            </div>
            
            {/* Bottom Bar */}
            <div className="mt-4 sm:mt-8 pt-4 border-t border-white/10 flex justify-between items-center">
                 <button 
                    onClick={toggleLockFeature}
                    className="flex items-center gap-2 sm:gap-3 group/btn focus:outline-none"
                >
                    <div className={`w-3 h-3 sm:w-4 sm:h-4 border border-white/40 flex items-center justify-center ${appState.isLockFeatureEnabled ? 'bg-white/20' : ''}`}>
                         {appState.isLockFeatureEnabled && <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-white" />}
                    </div>
                    <span className="text-[10px] sm:text-xs font-medium text-white/60 group-hover/btn:text-white transition-colors uppercase tracking-wider">
                         {appState.bioMode ? 'PARALYSIS_LOCK' : 'AUTO_LOCK'}
                    </span>
                </button>
            </div>

        </div>
      </div>

    </div>
  );
};

export default UI;