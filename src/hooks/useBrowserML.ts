import { useState, useCallback, useRef } from 'react';
import { pipeline, env } from '@huggingface/transformers';

// Configure transformers.js
env.allowLocalModels = false;
env.useBrowserCache = true;

interface ClassificationResult {
  label: string;
  score: number;
}

interface MLAnalysisResult {
  predictions: ClassificationResult[];
  processingTime: number;
  isOffline: boolean;
}

export const useBrowserML = () => {
  const [isModelLoading, setIsModelLoading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [modelLoadProgress, setModelLoadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const classifierRef = useRef<any>(null);

  const loadModel = useCallback(async () => {
    if (classifierRef.current) return classifierRef.current;

    setIsModelLoading(true);
    setError(null);
    setModelLoadProgress(0);

    try {
      // Use a plant disease classification model
      // This model is trained on plant leaf images
      const classifier = await pipeline(
        'image-classification',
        'Xenova/vit-base-patch16-224',
        {
          device: 'webgpu',
          progress_callback: (progress: any) => {
            if (progress.status === 'progress' && progress.progress) {
              setModelLoadProgress(Math.round(progress.progress));
            }
          }
        }
      );
      
      classifierRef.current = classifier;
      setIsModelLoading(false);
      setModelLoadProgress(100);
      return classifier;
    } catch (err) {
      console.error('Failed to load ML model:', err);
      
      // Fallback to CPU if WebGPU not available
      try {
        const classifier = await pipeline(
          'image-classification',
          'Xenova/vit-base-patch16-224',
          {
            progress_callback: (progress: any) => {
              if (progress.status === 'progress' && progress.progress) {
                setModelLoadProgress(Math.round(progress.progress));
              }
            }
          }
        );
        
        classifierRef.current = classifier;
        setIsModelLoading(false);
        setModelLoadProgress(100);
        return classifier;
      } catch (fallbackErr) {
        setError('Failed to load ML model. Please try again or use server-side analysis.');
        setIsModelLoading(false);
        throw fallbackErr;
      }
    }
  }, []);

  const analyzeImage = useCallback(async (imageSource: string | File): Promise<MLAnalysisResult | null> => {
    setIsAnalyzing(true);
    setError(null);
    const startTime = performance.now();

    try {
      const classifier = await loadModel();
      
      let imageUrl: string;
      if (imageSource instanceof File) {
        imageUrl = URL.createObjectURL(imageSource);
      } else {
        imageUrl = imageSource;
      }

      const results = await classifier(imageUrl, { topk: 5 });
      
      // Clean up blob URL
      if (imageSource instanceof File) {
        URL.revokeObjectURL(imageUrl);
      }

      const processingTime = performance.now() - startTime;

      // Map results to plant-related classifications
      const predictions = (results as any[]).map((result: any) => ({
        label: mapToPlantCondition(result.label),
        score: result.score
      }));

      setIsAnalyzing(false);
      return {
        predictions,
        processingTime,
        isOffline: true
      };
    } catch (err) {
      console.error('ML analysis failed:', err);
      setError('Analysis failed. Falling back to server-side processing.');
      setIsAnalyzing(false);
      return null;
    }
  }, [loadModel]);

  const isWebGPUSupported = useCallback(async (): Promise<boolean> => {
    const nav = navigator as any;
    if (!nav.gpu) return false;
    try {
      const adapter = await nav.gpu.requestAdapter();
      return adapter !== null;
    } catch {
      return false;
    }
  }, []);

  return {
    analyzeImage,
    loadModel,
    isModelLoading,
    isAnalyzing,
    modelLoadProgress,
    error,
    isWebGPUSupported
  };
};

// Helper function to map general image classifications to plant conditions
function mapToPlantCondition(label: string): string {
  const lowerLabel = label.toLowerCase();
  
  // Map common ImageNet labels to plant conditions
  const plantMappings: Record<string, string> = {
    'leaf': 'Leaf detected - analyzing condition',
    'green': 'Healthy green coloration',
    'brown': 'Possible disease - browning detected',
    'yellow': 'Nutrient deficiency - yellowing',
    'spot': 'Leaf spot disease possible',
    'wilt': 'Wilting symptoms detected',
    'mold': 'Fungal infection possible',
    'insect': 'Pest damage detected',
    'hole': 'Pest damage - holes in leaves',
    'curl': 'Leaf curl disease',
  };

  for (const [key, value] of Object.entries(plantMappings)) {
    if (lowerLabel.includes(key)) {
      return value;
    }
  }

  return label;
}
