import { Prediction } from '../types';
import { ObjectDetector, FilesetResolver } from '@mediapipe/tasks-vision';

let objectDetector: ObjectDetector | null = null;

export const loadModel = async (url?: string): Promise<void> => {
  console.log("Initializing MediaPipe Vision...");
  
  // Load WASM binaries
  const vision = await FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.2/wasm"
  );

  // Initialize Object Detector with EfficientDet-Lite0 (Fast & Accurate)
  // This model is comparable to YOLOv8-Nano in performance but optimized for web.
  objectDetector = await ObjectDetector.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath: "https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/float32/1/efficientdet_lite0.tflite",
      delegate: "GPU" // Use GPU acceleration
    },
    scoreThreshold: 0.4,
    runningMode: 'VIDEO'
  });
  
  console.log("MediaPipe EfficientDet Loaded");
};

export const predict = async (
  imageElement: HTMLVideoElement | HTMLCanvasElement
): Promise<Prediction[]> => {
  if (!objectDetector) return [];
  
  // MediaPipe expects a timestamp for video mode
  const startTimeMs = performance.now();
  const result = objectDetector.detectForVideo(imageElement, startTimeMs);

  if (!result.detections || result.detections.length === 0) return [];

  // Map MediaPipe structure to our App structure
  // detections: [{ categories: [{ categoryName: "cup", score: 0.9 }], boundingBox: ... }]
  const detections = result.detections.map(d => ({
      class: d.categories[0].categoryName,
      score: d.categories[0].score
  }));

  // LOGIC: Prioritize "Props" over "People"
  // If the user holds up a cell phone, we want to detect 'cell phone' even if 'person' has slightly higher confidence.
  const nonPersons = detections.filter((d: any) => d.class !== 'person' && d.score > 0.4);

  let bestResult;

  if (nonPersons.length > 0) {
    // If we found objects, pick the most confident one
    nonPersons.sort((a: any, b: any) => b.score - a.score);
    bestResult = nonPersons[0];
  } else {
    // Otherwise, fall back to whatever we found (likely 'person')
    bestResult = detections[0];
  }

  return [{
    className: bestResult.class,
    probability: bestResult.score
  }];
};

export const getModel = () => objectDetector;
export const isModelLoaded = () => !!objectDetector;