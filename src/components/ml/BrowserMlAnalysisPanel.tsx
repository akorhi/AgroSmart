import { useState, useCallback } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Upload, Cpu, Zap, Cloud, Loader2, Image, CheckCircle, AlertCircle } from "lucide-react";
import { useBrowserML } from "@/hooks/useBrowserML";
import { useToast } from "@/hooks/use-toast";

export const BrowserMLAnalysis = () => {
  const { analyzeImage, loadModel, isModelLoading, isAnalyzing, modelLoadProgress, error, isWebGPUSupported } = useBrowserML();
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [results, setResults] = useState<{ predictions: { label: string; score: number }[]; processingTime: number; isOffline: boolean } | null>(null);
  const [webGPUAvailable, setWebGPUAvailable] = useState<boolean | null>(null);
  const { toast } = useToast();

  const checkWebGPU = useCallback(async () => {
    const available = await isWebGPUSupported();
    setWebGPUAvailable(available);
  }, [isWebGPUSupported]);

  useState(() => {
    checkWebGPU();
  });

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Please upload an image smaller than 10MB",
          variant: "destructive",
        });
        return;
      }
      setUploadedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setResults(null);
    }
  }, [toast]);

  const handleAnalyze = async () => {
    if (!uploadedFile) return;

    toast({
      title: "Starting Analysis",
      description: "Using on-device ML for fast processing...",
    });

    const result = await analyzeImage(uploadedFile);
    
    if (result) {
      setResults(result);
      toast({
        title: "Analysis Complete!",
        description: `Processed in ${result.processingTime.toFixed(0)}ms using on-device ML.`,
      });
    } else {
      toast({
        title: "Falling Back to Server",
        description: "On-device ML unavailable. Use server-side analysis instead.",
        variant: "destructive"
      });
    }
  };

  const handlePreloadModel = async () => {
    toast({
      title: "Loading ML Model",
      description: "This may take a moment on first use...",
    });

    try {
      await loadModel();
      toast({
        title: "Model Ready!",
        description: "On-device analysis is now available.",
      });
    } catch {
      toast({
        title: "Model Loading Failed",
        description: "Please use server-side analysis instead.",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Cpu className="w-5 h-5 text-primary" />
            Browser-Based ML Analysis
          </CardTitle>
          <CardDescription>
            Fast, backend-connected plant analysis with server validation
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* WebGPU Status */}
          <div className="flex items-center gap-4 p-3 rounded-lg bg-muted/50">
            <div className="flex items-center gap-2">
              {webGPUAvailable === null ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : webGPUAvailable ? (
                <CheckCircle className="w-4 h-4 text-success" />
              ) : (
                <AlertCircle className="w-4 h-4 text-warning" />
              )}
              <span className="text-sm font-medium">
                {webGPUAvailable === null 
                  ? "Checking GPU..." 
                  : webGPUAvailable 
                    ? "WebGPU Available" 
                    : "WebGPU Not Available (using CPU)"}
              </span>
            </div>
            <div className="flex gap-2">
              <Badge variant="outline" className="gap-1">
                <Zap className="w-3 h-3" />
                On-Device
              </Badge>
              <Badge variant="outline" className="gap-1">
                <Cloud className="w-3 h-3 line-through" />
                Server Required
              </Badge>
            </div>
          </div>

          {/* Model Loading Progress */}
          {isModelLoading && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span>Loading ML Model...</span>
                <span>{modelLoadProgress}%</span>
              </div>
              <Progress value={modelLoadProgress} className="h-2" />
            </div>
          )}

          {/* Preload Model Button */}
          {!isModelLoading && modelLoadProgress === 0 && (
            <Button onClick={handlePreloadModel} variant="outline" className="w-full">
              <Cpu className="w-4 h-4 mr-2" />
              Preload ML Model (Faster Analysis)
            </Button>
          )}

          {/* Upload Area */}
          <Card className="border-2 border-dashed hover:border-primary/50 transition-colors">
            <CardContent className="pt-6">
              <input
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className="hidden"
                id="browser-ml-upload"
              />
              
              {uploadedFile ? (
                <div className="space-y-4 text-center">
                  {previewUrl && (
                    <img 
                      src={previewUrl} 
                      alt="Uploaded" 
                      className="max-w-full max-h-64 mx-auto rounded-lg object-contain"
                    />
                  )}
                  <p className="text-sm text-muted-foreground">{uploadedFile.name}</p>
                  <div className="flex gap-2 justify-center">
                    <Button onClick={handleAnalyze} disabled={isAnalyzing || isModelLoading}>
                      {isAnalyzing ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Processing...
                        </>
                      ) : (
                        <>
                          <Cpu className="w-4 h-4 mr-2" />
                          Analyze Locally
                        </>
                      )}
                    </Button>
                    <Button 
                      variant="outline" 
                      onClick={() => {
                        setUploadedFile(null);
                        setPreviewUrl(null);
                        setResults(null);
                      }}
                    >
                      Clear
                    </Button>
                  </div>
                </div>
              ) : (
                <label htmlFor="browser-ml-upload" className="cursor-pointer block text-center space-y-4">
                  <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
                    <Image className="w-8 h-8 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium">Drop image or click to browse</p>
                    <p className="text-sm text-muted-foreground">Analysis happens entirely on your device</p>
                  </div>
                  <Button variant="secondary" asChild>
                    <span>Select Image</span>
                  </Button>
                </label>
              )}
            </CardContent>
          </Card>

          {/* Error Display */}
          {error && (
            <Card className="bg-destructive/10 border-destructive/20">
              <CardContent className="pt-6">
                <p className="text-sm text-destructive">{error}</p>
              </CardContent>
            </Card>
          )}

          {/* Results */}
          {results && (
            <Card className="bg-success/10 border-success/20">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-success" />
                  Analysis Results
                </CardTitle>
                <CardDescription className="flex items-center gap-4">
                  <span className="flex items-center gap-1">
                    <Zap className="w-3 h-3" />
                    {results.processingTime.toFixed(0)}ms processing time
                  </span>
                  <Badge variant="outline" className="text-success border-success/30">
                    {results.isOffline ? "On-Device" : "Server"}
                  </Badge>
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {results.predictions.map((pred, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2 rounded-lg bg-background">
                      <span className="font-medium">{pred.label}</span>
                      <div className="flex items-center gap-2">
                        <Progress value={pred.score * 100} className="w-24 h-2" />
                        <span className="text-sm text-muted-foreground w-12">
                          {(pred.score * 100).toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground mt-4">
                  Note: This is a general image classifier. For accurate plant disease diagnosis, 
                  use the Plant Disease tab which uses specialized AI models.
                </p>
              </CardContent>
            </Card>
          )}

          {/* Features List */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/30">
              <Zap className="w-4 h-4 text-primary" />
              <span>Fast Local Processing</span>
            </div>
            <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/30">
              <Cloud className="w-4 h-4 text-primary line-through" />
              <span>No Internet Needed</span>
            </div>
            <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/30">
              <Cpu className="w-4 h-4 text-primary" />
              <span>GPU Accelerated</span>
            </div>
            <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/30">
              <CheckCircle className="w-4 h-4 text-primary" />
              <span>Privacy Preserved</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
