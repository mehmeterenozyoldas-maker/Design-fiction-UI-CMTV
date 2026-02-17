import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GRID_WIDTH, GRID_HEIGHT, PARTICLE_SIZE, Prediction } from '../types';

interface GlitchParticlesProps {
  videoRef: React.RefObject<HTMLVideoElement>;
  prediction: Prediction | null;
  distortionOverride: number;
  noiseOverride: number;
  scanSpeed: number;
  scanIntensity: number;
  isFrozen: boolean;
  bioMode: boolean;
}

const SCAN_WIDTH = 8.0;

const GlitchParticles: React.FC<GlitchParticlesProps> = ({ 
  videoRef, 
  prediction,
  distortionOverride,
  noiseOverride,
  scanSpeed,
  scanIntensity,
  isFrozen,
  bioMode
}) => {
  const pointsRef = useRef<THREE.Points>(null);
  const noise = useMemo(() => new SimplexNoise(), []);

  // Initialize particles
  const [positions, colors, initialPositions] = useMemo(() => {
    const pos = [];
    const col = [];
    const initPos = [];
    const w = GRID_WIDTH;
    const h = GRID_HEIGHT;
    
    // Cylinder Geometry parameters
    const radius = 100; 
    
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const u = (x - w / 2);
        const v = (y - h / 2);
        const angle = (u / w) * Math.PI * 0.8; 
        const cx = Math.sin(angle) * radius;
        const cz = Math.cos(angle) * radius - radius; 
        const cy = v * -0.6;

        pos.push(cx, cy, cz);
        initPos.push(cx, cy, cz);
        col.push(1, 1, 1);
      }
    }
    return [
      new Float32Array(pos),
      new Float32Array(col),
      new Float32Array(initPos)
    ];
  }, []);

  const effectState = useRef({
    distortionAmp: 0,
    noiseAmp: 0,
    targetDistortion: 0,
    targetNoise: 0,
    scanY: -50,
  });

  const tempCanvas = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = GRID_WIDTH;
    canvas.height = GRID_HEIGHT;
    return canvas;
  }, []);
  
  const tempCtx = useMemo(() => {
    return tempCanvas.getContext('2d', { willReadFrequently: true });
  }, [tempCanvas]);

  // Handle AI targets
  useEffect(() => {
    const state = effectState.current;
    let aiDistortion = 0;
    let aiNoise = 0;

    if (prediction) {
        if (prediction.probability > 0.6) {
             aiDistortion = 0.5; 
        } else {
             aiNoise = 2.0;
        }
    }
    state.targetDistortion = aiDistortion + distortionOverride;
    state.targetNoise = aiNoise + noiseOverride;
  }, [prediction, distortionOverride, noiseOverride]);

  useFrame((state) => {
    if (!pointsRef.current || !videoRef.current || !tempCtx) return;
    
    const video = videoRef.current;
    const es = effectState.current;
    const time = state.clock.elapsedTime;

    if (!isFrozen) {
        if (video.readyState === 4) {
            tempCtx.drawImage(video, 0, 0, GRID_WIDTH, GRID_HEIGHT);
        }
        es.scanY += scanSpeed;
        if (es.scanY > 50) es.scanY = -50;
    }

    const frame = tempCtx.getImageData(0, 0, GRID_WIDTH, GRID_HEIGHT);
    const data = frame.data;

    // Smooth LERP
    es.distortionAmp += (es.targetDistortion - es.distortionAmp) * 0.1;
    es.noiseAmp += (es.targetNoise - es.noiseAmp) * 0.1;
    
    const geom = pointsRef.current.geometry;
    const posAttr = geom.attributes.position;
    const colAttr = geom.attributes.color;

    // Organic Global Rotation
    pointsRef.current.rotation.y = Math.sin(time * 0.1) * 0.05;
    pointsRef.current.rotation.z = Math.sin(time * 0.05) * 0.02;

    const isPerson = prediction?.className === 'person' && prediction.probability > 0.6;
    let pixelIndex = 0;
    let vertexIndex = 0;

    for (let i = 0; i < GRID_WIDTH * GRID_HEIGHT; i++) {
      
      const r = data[pixelIndex] / 255;
      const g = data[pixelIndex + 1] / 255;
      const b = data[pixelIndex + 2] / 255;
      const brightness = (r + g + b) / 3;

      let x = initialPositions[vertexIndex];
      let y = initialPositions[vertexIndex + 1];
      let z = initialPositions[vertexIndex + 2];

      // --- BIO-PHYSICS ENGINE ---
      
      if (bioMode) {
          // 1. BREATHING GRID
          // The grid expands and contracts rhythmically
          const breath = Math.sin(time + y * 0.1) * 0.5;
          x += x * breath * 0.05;
          z += brightness * 20; // Base depth

          // 2. SPIKES (Growth)
          // High brightness areas (faces) spike outwards violently
          if (brightness > 0.6) {
             const spike = Math.pow(brightness, 4) * (scanIntensity * 100);
             z += spike;
          }

          // 3. MUTATION (Swirl/Vortex)
          // If distortion is high, geometry starts to swirl
          if (es.distortionAmp > 10) {
             const swirlStrength = es.distortionAmp * 0.01;
             const angle = Math.atan2(y, x) + (swirlStrength * Math.sin(time));
             const rad = Math.sqrt(x*x + y*y);
             x = Math.cos(angle) * rad;
             y = Math.sin(angle) * rad;
          }

          // 4. ORGANIC NOISE
          const noiseVal = noise.noise3D(x * 0.05, y * 0.05, time * 0.5);
          z += noiseVal * es.distortionAmp * 2;

      } else {
          // Default Mode Physics
          z += brightness * 50;
          if (es.distortionAmp > 0.01) {
             const noiseVal = noise.noise3D(x * 0.04, y * 0.04, time * 1.2);
             z += noiseVal * es.distortionAmp * 3.0 * (0.5 + brightness);
          }
      }

      // Noise override (Cell Decay)
      if (es.noiseAmp > 0.01) {
        const decay = bioMode ? es.noiseAmp * 2 : es.noiseAmp; // Double decay in bio mode
        x += (Math.random() - 0.5) * decay;
        y += (Math.random() - 0.5) * decay;
        z += (Math.random() - 0.5) * decay * 5;
      }

      posAttr.setXYZ(i, x, y, z);

      // --- BIO-COLOR PALETTE ---
      let cr, cg, cb;

      if (bioMode) {
          // Toxic Green / Purple Palette
          // Low brightness = Deep Purple
          // High brightness = Neon Green / White
          
          if (brightness < 0.2) {
              cr = 0.2 * brightness;
              cg = 0.0;
              cb = 0.4 * brightness + Math.sin(time)*0.1;
          } else {
              cr = brightness * 0.2;
              cg = brightness * 1.5; // Overdrive green
              cb = brightness * 0.2;
          }

          // Scanline adds a pulsing vein effect
          const distToScan = Math.abs(y - es.scanY);
          if (distToScan < SCAN_WIDTH) {
              const vein = (1.0 - (distToScan / SCAN_WIDTH)) * scanIntensity;
              cr += vein * 0.8; // Pink veins
              cg -= vein;
              cb += vein * 0.5;
          }

      } else {
          // Standard Digital Color
          cr = r; cg = g; cb = b;
          const distToScan = Math.abs(y - es.scanY);
          if (distToScan < SCAN_WIDTH) {
            const beam = (1.0 - (distToScan / SCAN_WIDTH)) * scanIntensity;
            cr += beam; cg += beam; cb += beam;
          }
      }
      
      colAttr.setXYZ(i, Math.min(1, cr), Math.min(1, cg), Math.min(1, cb));

      pixelIndex += 4;
      vertexIndex += 3; 
    }

    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={positions.length / 3}
          array={positions}
          itemSize={3}
          usage={THREE.DynamicDrawUsage}
        />
        <bufferAttribute
          attach="attributes-color"
          count={colors.length / 3}
          array={colors}
          itemSize={3}
          usage={THREE.DynamicDrawUsage}
        />
      </bufferGeometry>
      <pointsMaterial
        size={bioMode ? PARTICLE_SIZE * 1.2 : PARTICLE_SIZE}
        vertexColors={true}
        blending={THREE.AdditiveBlending}
        depthTest={false}
        transparent={true}
        opacity={bioMode ? 0.8 : 0.9}
      />
    </points>
  );
};

// --- SIMPLEX NOISE UTILITY ---
class SimplexNoise {
    private p: Uint8Array;
    private perm: Uint8Array;
    private permMod12: Uint8Array;
    private grad3: Float32Array;
    constructor(random = Math.random) {
      this.p = new Uint8Array(256);
      for (let i = 0; i < 256; i++) { this.p[i] = Math.floor(random() * 256); }
      this.perm = new Uint8Array(512);
      this.permMod12 = new Uint8Array(512);
      for (let i = 0; i < 512; i++) {
        this.perm[i] = this.p[i & 255];
        this.permMod12[i] = this.perm[i] % 12;
      }
      this.grad3 = new Float32Array([1,1,0,-1,1,0,1,-1,0,-1,-1,0,1,0,1,-1,0,1,1,0,-1,-1,0,-1,0,1,1,0,-1,1,0,1,-1,0,-1,-1]);
    }
    noise3D(xin: number, yin: number, zin: number): number {
      const permMod12 = this.permMod12, perm = this.perm, grad3 = this.grad3;
      const F3 = 1.0/3.0, G3 = 1.0/6.0;
      const s = (xin+yin+zin)*F3;
      const i = Math.floor(xin+s), j = Math.floor(yin+s), k = Math.floor(zin+s);
      const t = (i+j+k)*G3;
      const X0 = i-t, Y0 = j-t, Z0 = k-t;
      const x0 = xin-X0, y0 = yin-Y0, z0 = zin-Z0;
      let i1, j1, k1, i2, j2, k2;
      if(x0>=y0){ if(y0>=z0){ i1=1; j1=0; k1=0; i2=1; j2=1; k2=0; } else if(x0>=z0){ i1=1; j1=0; k1=0; i2=1; j2=0; k2=1; } else { i1=0; j1=0; k1=1; i2=1; j2=0; k2=1; } }
      else { if(y0<z0){ i1=0; j1=0; k1=1; i2=0; j2=1; k2=1; } else if(x0<z0){ i1=0; j1=1; k1=0; i2=0; j2=1; k2=1; } else { i1=0; j1=1; k1=0; i2=1; j2=1; k2=0; } }
      const x1 = x0-i1+G3, y1 = y0-j1+G3, z1 = z0-k1+G3;
      const x2 = x0-i2+2.0*G3, y2 = y0-j2+2.0*G3, z2 = z0-k2+2.0*G3;
      const x3 = x0-1.0+3.0*G3, y3 = y0-1.0+3.0*G3, z3 = z0-1.0+3.0*G3;
      const ii = i&255, jj = j&255, kk = k&255;
      let t0 = 0.6-x0*x0-y0*y0-z0*z0, n0=0.0;
      if(t0>=0) { const gi0 = permMod12[ii+perm[jj+perm[kk]]]*3; t0 *= t0; n0 = t0*t0*(grad3[gi0]*x0+grad3[gi0+1]*y0+grad3[gi0+2]*z0); }
      let t1 = 0.6-x1*x1-y1*y1-z1*z1, n1=0.0;
      if(t1>=0) { const gi1 = permMod12[ii+i1+perm[jj+j1+perm[kk+k1]]]*3; t1 *= t1; n1 = t1*t1*(grad3[gi1]*x1+grad3[gi1+1]*y1+grad3[gi1+2]*z1); }
      let t2 = 0.6-x2*x2-y2*y2-z2*z2, n2=0.0;
      if(t2>=0) { const gi2 = permMod12[ii+i2+perm[jj+j2+perm[kk+k2]]]*3; t2 *= t2; n2 = t2*t2*(grad3[gi2]*x2+grad3[gi2+1]*y2+grad3[gi2+2]*z2); }
      let t3 = 0.6-x3*x3-y3*y3-z3*z3, n3=0.0;
      if(t3>=0) { const gi3 = permMod12[ii+1+perm[jj+1+perm[kk+1]]]*3; t3 *= t3; n3 = t3*t3*(grad3[gi3]*x3+grad3[gi3+1]*y3+grad3[gi3+2]*z3); }
      return 32.0*(n0+n1+n2+n3);
    }
}

export default GlitchParticles;