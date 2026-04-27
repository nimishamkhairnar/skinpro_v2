"use client"

import { useState, useCallback, useRef, useEffect } from "react"
import { Upload, X, ImageIcon, AlertCircle, CheckCircle2, Utensils, Activity, Camera, Video, StopCircle, Shield, Heart, Droplets, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

interface PredictionResult {
  disease: string
  confidence: number
  isUncertain: boolean
  isNotSkin?: boolean
  description: string
  reassurance: string
  dietRecommendations: string[]
  lifestyleTips: string[]
  whenToConsultDoctor: string
  heatmap?: string
  heatmapMethod?: string
  heatmapModel?: string
}

interface SkinTypeResult {
  type: string
  confidence: number
  isUncertain: boolean
  isNotSkin?: boolean
  description: string
  dietRecommendations: string[]
  skincareRoutine: string[]
  productRecommendations: string[]
}



export function PredictionSection() {
  const [image, setImage] = useState<string | null>(null)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [result, setResult] = useState<PredictionResult | null>(null)
  const [skinTypeResult, setSkinTypeResult] = useState<SkinTypeResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isCameraActive, setIsCameraActive] = useState(false)
  const [activeTab, setActiveTab] = useState("upload")
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)

  // Warm up the ML backend on mount so the Railway container is ready
  // by the time the user uploads an image (avoids 2-minute cold-start wait).
  useEffect(() => {
    fetch("/api/predict", { method: "GET" }).catch(() => {})
  }, [])

  // Callback ref: React calls this when the <video> DOM node mounts/unmounts.
  // This guarantees the element exists when we attach the camera stream.
  const videoCallbackRef = useCallback((node: HTMLVideoElement | null) => {
    (videoRef as React.MutableRefObject<HTMLVideoElement | null>).current = node
    if (node && streamRef.current) {
      node.srcObject = streamRef.current
      node.play().catch(() => {})
    }
  }, [])

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }, [])

  const handleDragIn = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(true)
  }, [])

  const handleDragOut = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)

    const files = e.dataTransfer.files
    if (files && files.length > 0) {
      handleFile(files[0])
    }
  }, [])

  const handleFile = (file: File) => {
    if (file.type.startsWith("image/")) {
      setImageFile(file)
      setError(null)
      const reader = new FileReader()
      reader.onload = (e) => {
        setImage(e.target?.result as string)
        setResult(null)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      handleFile(files[0])
    }
  }

  const analyzeImage = async () => {
    if (!imageFile && !image) return
    
    setIsAnalyzing(true)
    setError(null)
    
    try {
      const formData = new FormData()
      
      // If we have a file, use it directly; otherwise convert base64 to blob
      if (imageFile) {
        formData.append("image", imageFile)
      } else if (image) {
        // Convert base64 to blob for camera captures
        const response = await fetch(image)
        const blob = await response.blob()
        formData.append("image", blob, "capture.jpg")
      }
      
      const res = await fetch("/api/predict", {
        method: "POST",
        body: formData,
      })
      
      const data = await res.json()
      
      if (!res.ok) {
        throw new Error(data.error || "Failed to analyze image")
      }
      
      if (data.success && data.prediction) {
        setResult({
          disease: data.prediction.disease,
          confidence: data.prediction.confidence,
          isUncertain: data.prediction.isUncertain || false,
          description: data.prediction.description,
          reassurance: data.prediction.reassurance,
          dietRecommendations: data.prediction.dietRecommendations,
          lifestyleTips: data.prediction.lifestyleTips,
          whenToConsultDoctor: data.prediction.whenToConsultDoctor,
          heatmap: data.prediction.heatmap,
          heatmapMethod: data.prediction.heatmapMethod,
          heatmapModel: data.prediction.heatmapModel,
        })
        if (data.skinType) {
          setSkinTypeResult({
            type: data.skinType.type,
            confidence: data.skinType.confidence,
            isUncertain: data.skinType.isUncertain || false,
            description: data.skinType.description,
            dietRecommendations: data.skinType.dietRecommendations,
            skincareRoutine: data.skinType.skincareRoutine,
            productRecommendations: data.skinType.productRecommendations,
          })
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred. Please try again.")
    } finally {
      setIsAnalyzing(false)
    }
  }

  const clearImage = () => {
    setImage(null)
    setImageFile(null)
    setResult(null)
    setSkinTypeResult(null)
    setError(null)
  }

  const startCamera = async () => {
    try {
      // Camera API requires HTTPS (or localhost)
      if (
        typeof window !== "undefined" &&
        window.location.protocol !== "https:" &&
        window.location.hostname !== "localhost" &&
        window.location.hostname !== "127.0.0.1"
      ) {
        setError("Camera requires a secure connection (HTTPS). Please access this site via HTTPS.")
        return
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setError("Camera is not supported in this browser. Please use a modern browser like Chrome, Firefox, or Safari.")
        return
      }

      // Try front camera first, fall back to any camera
      let stream: MediaStream
      try {
        stream = await navigator.mediaDevices.getUserMedia({ 
          video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } } 
        })
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ video: true })
      }
      streamRef.current = stream
      // Set active so the <video> element mounts in the DOM.
      // The videoCallbackRef will attach the stream when the element appears.
      setIsCameraActive(true)
      setError(null)

      // Safety net: if the callback ref already fired before the stream was
      // stored, retry attachment after React has committed the DOM.
      requestAnimationFrame(() => {
        if (videoRef.current && streamRef.current && !videoRef.current.srcObject) {
          videoRef.current.srcObject = streamRef.current
          videoRef.current.play().catch(() => {})
        }
      })
    } catch (err) {
      const e = err as DOMException
      if (e.name === "NotAllowedError") {
        setError("Camera access was denied. Please allow camera permission in your browser settings and try again.")
      } else if (e.name === "NotFoundError") {
        setError("No camera found on this device.")
      } else if (e.name === "NotReadableError" || e.name === "AbortError") {
        setError("Camera is in use by another application. Please close other apps using the camera and try again.")
      } else {
        setError("Unable to access camera. Please check permissions and ensure you are using HTTPS.")
      }
    }
  }

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
      streamRef.current = null
    }
    setIsCameraActive(false)
  }

  const captureImage = () => {
    if (videoRef.current && videoRef.current.videoWidth > 0 && videoRef.current.videoHeight > 0) {
      const canvas = document.createElement("canvas")
      canvas.width = videoRef.current.videoWidth
      canvas.height = videoRef.current.videoHeight
      const ctx = canvas.getContext("2d")
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0)
        const dataUrl = canvas.toDataURL("image/jpeg", 0.9)
        // Convert canvas to File for direct upload
        canvas.toBlob((blob) => {
          if (blob) {
            const file = new File([blob], "camera-capture.jpg", { type: "image/jpeg" })
            setImageFile(file)
          }
        }, "image/jpeg", 0.9)
        setImage(dataUrl)
        setResult(null)
        setSkinTypeResult(null)
        setError(null)
        stopCamera()
        setActiveTab("upload")
      }
    } else {
      setError("Camera not ready yet. Please wait a moment and try again.")
    }
  }

  // Stop camera when switching away from camera tab
  useEffect(() => {
    if (activeTab !== "camera" && isCameraActive) {
      stopCamera()
    }
  }, [activeTab])

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop())
      }
    }
  }, [])

  return (
    <section id="prediction" className="py-16 sm:py-24 relative overflow-hidden">
      {/* Background blobs */}
      <div className="absolute top-20 right-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl animate-blob" />
      <div className="absolute bottom-20 left-0 w-80 h-80 bg-secondary/5 rounded-full blur-3xl animate-blob-reverse animation-delay-2000" />
      <div className="absolute top-1/2 left-1/2 w-64 h-64 bg-chart-4/5 rounded-full blur-3xl animate-blob animation-delay-4000" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <div className="text-center mb-10 sm:mb-14 animate-fade-in-up">
          <p className="text-primary font-semibold mb-2 text-sm uppercase tracking-wider">AI Prediction</p>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-foreground mb-4 text-balance">
            Analyze Your{" "}
            <span className="gradient-text">Skin Health</span>
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto text-pretty text-base sm:text-lg">
            Our AI will analyze your image and provide detailed insights within seconds.
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-6 sm:gap-8 max-w-6xl mx-auto">
          {/* Upload Section */}
          <Card className="shadow-xl rounded-2xl border-border/50 glass-card animate-fade-in-left delay-200">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2.5 text-foreground text-lg">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                  <ImageIcon className="w-5 h-5 text-primary" />
                </div>
                Capture or Upload
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!image ? (
                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                  <TabsList className="grid w-full grid-cols-2 mb-4 h-11 rounded-xl bg-muted/70">
                    <TabsTrigger value="upload" className="gap-2 rounded-lg data-[state=active]:shadow-md transition-all">
                      <Upload className="w-4 h-4" />
                      Upload
                    </TabsTrigger>
                    <TabsTrigger value="camera" className="gap-2 rounded-lg data-[state=active]:shadow-md transition-all">
                      <Camera className="w-4 h-4" />
                      Live Scan
                    </TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="upload" className="mt-0">
                    <div
                      className={`relative border-2 border-dashed rounded-2xl p-8 sm:p-12 text-center transition-all duration-300 ${
                        isDragging
                          ? "border-primary bg-primary/5 scale-[1.02] shadow-lg shadow-primary/10"
                          : "border-border hover:border-primary/50 hover:bg-primary/[0.02]"
                      }`}
                      onDragEnter={handleDragIn}
                      onDragLeave={handleDragOut}
                      onDragOver={handleDrag}
                      onDrop={handleDrop}
                    >
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileInput}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                      <div className="w-20 h-20 mx-auto mb-5 rounded-2xl bg-gradient-to-br from-primary/15 to-secondary/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                        <Upload className="w-9 h-9 text-primary" />
                      </div>
                      <p className="text-foreground font-semibold text-lg mb-1">
                        Drag and drop your image
                      </p>
                      <p className="text-sm text-muted-foreground">
                        or click to browse from your device
                      </p>
                      <div className="flex items-center justify-center gap-2 mt-5 text-xs text-muted-foreground">
                        <span className="px-2 py-0.5 rounded-md bg-muted">JPG</span>
                        <span className="px-2 py-0.5 rounded-md bg-muted">PNG</span>
                        <span className="px-2 py-0.5 rounded-md bg-muted">WEBP</span>
                        <span className="text-muted-foreground/60">max 10MB</span>
                      </div>
                    </div>
                  </TabsContent>
                  
                  <TabsContent value="camera" className="mt-0">
                    <div className="rounded-2xl overflow-hidden bg-muted/50 border border-border">
                      {isCameraActive ? (
                        <div className="relative">
                          <video
                            ref={videoCallbackRef}
                            autoPlay
                            playsInline
                            muted
                            className="w-full h-64 sm:h-72 object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent pointer-events-none" />
                          <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-3">
                            <Button
                              onClick={captureImage}
                              size="lg"
                              className="gap-2 shadow-xl rounded-xl animate-pulse-glow"
                            >
                              <Camera className="w-5 h-5" />
                              Capture
                            </Button>
                            <Button
                              onClick={stopCamera}
                              size="lg"
                              variant="outline"
                              className="gap-2 bg-card/90 backdrop-blur-sm rounded-xl shadow-lg"
                            >
                              <StopCircle className="w-5 h-5" />
                              Stop
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="p-8 sm:p-12 text-center">
                          <div className="w-20 h-20 mx-auto mb-5 rounded-2xl bg-gradient-to-br from-primary/15 to-secondary/10 flex items-center justify-center">
                            <Video className="w-9 h-9 text-primary" />
                          </div>
                          <p className="text-foreground font-semibold text-lg mb-1">
                            Use your camera for live scan
                          </p>
                          <p className="text-sm text-muted-foreground mb-5">
                            Point your camera at the affected skin area
                          </p>
                          <Button onClick={startCamera} className="gap-2 rounded-xl h-11 px-6">
                            <Camera className="w-4 h-4" />
                            Start Camera
                          </Button>
                          {error && (
                            <div className="mt-4 p-4 rounded-2xl bg-destructive/10 border border-destructive/20 flex items-start gap-3">
                              <AlertCircle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
                              <p className="text-sm text-destructive text-left">{error}</p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2.5 mt-3 p-3 rounded-xl bg-secondary/5 border border-secondary/10 text-sm text-muted-foreground">
                      <Shield className="w-4 h-4 text-secondary shrink-0" />
                      Your image is private and not stored
                    </div>
                  </TabsContent>
                </Tabs>
              ) : (
                <div className="space-y-4">
                  <div className="relative rounded-2xl overflow-hidden bg-muted/50 border border-border">
                    <img
                      src={image}
                      alt="Uploaded skin image"
                      className="w-full h-64 sm:h-72 object-contain"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent pointer-events-none" />
                    <button
                      onClick={clearImage}
                      className="absolute top-3 right-3 p-2.5 rounded-xl bg-card/90 backdrop-blur-sm hover:bg-card text-foreground shadow-lg transition-all hover:scale-105"
                      aria-label="Remove image"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  {isAnalyzing ? (
                    <div className="p-6 sm:p-8 rounded-2xl bg-gradient-to-br from-primary/5 to-secondary/5 border border-primary/10">
                      <div className="flex flex-col items-center gap-5">
                        <div className="relative w-20 h-20">
                          <div className="absolute inset-0 rounded-full border-4 border-muted" />
                          <div className="absolute inset-0 rounded-full border-4 border-primary border-t-transparent animate-spin" />
                          <div className="absolute inset-2 rounded-full border-4 border-secondary border-b-transparent animate-spin [animation-direction:reverse] [animation-duration:0.8s]" />
                          <div className="absolute inset-4 rounded-full bg-gradient-to-br from-primary/10 to-secondary/10" />
                          <Activity className="absolute inset-0 m-auto w-7 h-7 text-primary animate-pulse" />
                        </div>
                        <div className="text-center">
                          <p className="font-bold text-foreground text-lg">Analyzing your image...</p>
                          <p className="text-sm text-muted-foreground mt-1">AI is processing the skin condition</p>
                          <p className="text-xs text-muted-foreground/70 mt-2">First request may take up to a minute (free hosting cold-start)</p>
                        </div>
                        <div className="flex gap-1.5">
                          <span className="w-2.5 h-2.5 bg-primary rounded-full animate-bounce [animation-delay:0ms]" />
                          <span className="w-2.5 h-2.5 bg-primary/70 rounded-full animate-bounce [animation-delay:150ms]" />
                          <span className="w-2.5 h-2.5 bg-primary/40 rounded-full animate-bounce [animation-delay:300ms]" />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {error && (
                        <div className="p-4 rounded-2xl bg-destructive/10 border border-destructive/20 flex items-start gap-3">
                          <AlertCircle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
                          <p className="text-sm text-destructive">{error}</p>
                        </div>
                      )}
                      <Button
                        onClick={analyzeImage}
                        className="w-full h-13 text-lg gap-2.5 rounded-xl animate-pulse-glow font-semibold"
                      >
                        <Activity className="w-5 h-5" />
                        Analyze Image
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Results Section */}
          <div className="space-y-5 animate-fade-in-right delay-300">
            {result ? (
              result.isNotSkin ? (
                /* ---- Not a Skin Image ---- */
                <Card className="shadow-xl rounded-2xl border-chart-4/20 overflow-hidden animate-scale-in">
                  <div className="h-1 bg-gradient-to-r from-chart-4 via-destructive to-chart-4" />
                  <CardContent className="py-12 text-center space-y-4">
                    <div className="w-20 h-20 mx-auto rounded-3xl bg-gradient-to-br from-chart-4/15 to-destructive/10 flex items-center justify-center">
                      <AlertCircle className="w-10 h-10 text-chart-4" />
                    </div>
                    <h3 className="text-2xl font-bold text-foreground">Not a Skin Image</h3>
                    <p className="text-muted-foreground max-w-md mx-auto leading-relaxed">
                      The image you uploaded doesn&apos;t appear to contain skin. Please upload or capture a clear, close-up photo of your face or the skin area you&apos;d like analyzed.
                    </p>
                    <div className="p-4 rounded-2xl bg-muted/50 max-w-sm mx-auto">
                      <p className="text-sm text-muted-foreground">
                        <strong>Tips for best results:</strong>
                      </p>
                      <ul className="text-sm text-muted-foreground mt-2 space-y-1 text-left">
                        <li className="flex items-start gap-2"><CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" /> Use good, natural lighting</li>
                        <li className="flex items-start gap-2"><CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" /> Take a close-up of the skin area</li>
                        <li className="flex items-start gap-2"><CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" /> Make sure skin is clearly visible</li>
                        <li className="flex items-start gap-2"><CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" /> Avoid blurry or dark images</li>
                      </ul>
                    </div>
                  </CardContent>
                </Card>
              ) : (
              <>
                {/* Skin Type Result — shown first as primary result */}
                {skinTypeResult && (
                  <Card className="shadow-xl rounded-2xl border-primary/20 overflow-hidden animate-scale-in">
                    <div className="h-1 bg-gradient-to-r from-primary via-secondary to-primary" />
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center gap-2.5 text-foreground">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                          <Droplets className="w-5 h-5 text-primary" />
                        </div>
                        Your Skin Type
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="p-4 rounded-2xl bg-gradient-to-br from-primary/8 to-primary/3 border border-primary/10">
                        <p className="text-xs text-muted-foreground mb-1 uppercase tracking-wider font-medium">Detected Skin Type</p>
                        <p className="text-2xl sm:text-3xl font-bold text-foreground">
                          {skinTypeResult.isUncertain ? "Could Not Determine" : `${skinTypeResult.type} Skin`}
                        </p>
                      </div>
                      {!skinTypeResult.isUncertain && (
                        <div>
                          <div className="flex justify-between mb-2">
                            <span className="text-sm text-muted-foreground">Confidence</span>
                            <span className="text-sm font-bold text-primary">{skinTypeResult.confidence}%</span>
                          </div>
                          <Progress value={skinTypeResult.confidence} className="h-3 rounded-full" />
                        </div>
                      )}
                      {skinTypeResult.isUncertain && (
                        <div className="p-3.5 rounded-xl bg-chart-4/10 border border-chart-4/20">
                          <p className="text-sm text-chart-4 flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            {skinTypeResult.description || "Please upload a clear, well-lit photo of your face or skin for accurate results."}
                          </p>
                        </div>
                      )}
                      {!skinTypeResult.isUncertain && (
                        <p className="text-muted-foreground text-sm leading-relaxed">
                          {skinTypeResult.description}
                        </p>
                      )}
                    </CardContent>
                  </Card>
                )}

                {/* Skincare Routine — only if skin type is confident */}
                {skinTypeResult && !skinTypeResult.isUncertain && (
                  <Card className="shadow-xl rounded-2xl glass-card animate-scale-in delay-100">
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center gap-2.5 text-foreground">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-chart-4/20 to-chart-4/5 flex items-center justify-center">
                          <Sparkles className="w-5 h-5 text-chart-4" />
                        </div>
                        Recommended Skincare Routine
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-3">
                        {skinTypeResult.skincareRoutine.map((step, index) => (
                          <li key={index} className="flex items-start gap-3 p-3 rounded-xl hover:bg-muted/50 transition-colors">
                            <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                              <span className="text-xs font-bold text-primary">{index + 1}</span>
                            </div>
                            <span className="text-muted-foreground text-sm leading-relaxed">{step}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                )}

                {/* Skin Health Check (Disease) */}
                <Card className="shadow-xl rounded-2xl border-secondary/20 overflow-hidden animate-scale-in delay-200">
                  <div className="h-1 bg-gradient-to-r from-secondary via-chart-2 to-secondary" />
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2.5 text-foreground">
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-secondary/20 to-secondary/5 flex items-center justify-center">
                        <Shield className="w-5 h-5 text-secondary" />
                      </div>
                      Skin Health Check
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="p-4 rounded-2xl bg-gradient-to-br from-secondary/8 to-secondary/3 border border-secondary/10">
                      <p className="text-xs text-muted-foreground mb-1 uppercase tracking-wider font-medium">
                        {result.isUncertain ? "Result" : "Detected Condition"}
                      </p>
                      <p className="text-2xl sm:text-3xl font-bold text-foreground">
                        {result.isUncertain ? "No Issues Detected" : result.disease}
                      </p>
                    </div>
                    <div>
                      <div className="flex justify-between mb-2">
                        <span className="text-sm text-muted-foreground">Confidence</span>
                        <span className="text-sm font-bold text-primary">{result.confidence}%</span>
                      </div>
                      <Progress value={result.confidence} className="h-3 rounded-full" />
                    </div>
                    {result.isUncertain && (
                      <div className="p-3.5 rounded-xl bg-chart-4/10 border border-chart-4/20">
                        <p className="text-sm text-chart-4 flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          The model could not confidently identify a condition. This does not mean your skin is healthy — consult a dermatologist if you have concerns.
                        </p>
                      </div>
                    )}
                    <p className="text-muted-foreground text-sm leading-relaxed">
                      {result.description}
                    </p>
                    <div className="p-4 rounded-2xl bg-gradient-to-br from-secondary/10 to-secondary/5 border border-secondary/15">
                      <div className="flex items-start gap-3">
                        <Heart className="w-5 h-5 text-secondary shrink-0 mt-0.5 animate-pulse" />
                        <p className="text-sm text-foreground leading-relaxed">
                          {result.reassurance}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Diet Recommendations — combined from both models */}
                <Card className="shadow-xl rounded-2xl glass-card animate-scale-in delay-300">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2.5 text-foreground">
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-chart-2/20 to-chart-2/5 flex items-center justify-center">
                        <Utensils className="w-5 h-5 text-chart-2" />
                      </div>
                      Diet Recommendations
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {(skinTypeResult && !skinTypeResult.isUncertain
                        ? skinTypeResult.dietRecommendations
                        : result.dietRecommendations
                      ).map((rec, index) => (
                        <li key={index} className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-muted/50 transition-colors">
                          <CheckCircle2 className="w-5 h-5 text-secondary shrink-0 mt-0.5" />
                          <span className="text-muted-foreground text-sm leading-relaxed">{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>

                {/* Lifestyle Tips */}
                <Card className="shadow-xl rounded-2xl glass-card animate-scale-in delay-400">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2.5 text-foreground">
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                        <Activity className="w-5 h-5 text-primary" />
                      </div>
                      Lifestyle Tips
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {result.lifestyleTips.map((tip, index) => (
                        <li key={index} className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-muted/50 transition-colors">
                          <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                          <span className="text-muted-foreground text-sm leading-relaxed">{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>

                {/* When to Consult Doctor — only for non-healthy */}
                {!result.isUncertain && result.heatmap && (
                  <Card className="shadow-xl rounded-2xl overflow-hidden animate-scale-in delay-450 border-primary/20">
                    <div className="h-1 bg-gradient-to-r from-primary/60 via-secondary to-primary/60" />
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center gap-2.5 text-foreground">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary/15 to-secondary/15 flex items-center justify-center">
                          <Sparkles className="w-5 h-5 text-primary" />
                        </div>
                        AI Focus Map (Grad-CAM)
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <p className="text-muted-foreground text-sm leading-relaxed">
                        This heatmap shows the regions the AI focused on when making its prediction.
                        Warmer colors (red/yellow) indicate areas of higher importance, helping you
                        understand <em>why</em> the model reached its conclusion.
                      </p>
                      <div className="rounded-xl overflow-hidden border border-border/50 bg-muted/30">
                        <img
                          src={result.heatmap}
                          alt="Grad-CAM heatmap visualization"
                          className="w-full h-auto block"
                        />
                      </div>
                      {result.heatmapModel && (
                        <p className="text-xs text-muted-foreground/70">
                          Method: <span className="font-mono">{result.heatmapMethod || "grad_cam"}</span>
                          {" · "}Model: <span className="font-mono">{result.heatmapModel}</span>
                        </p>
                      )}
                    </CardContent>
                  </Card>
                )}

                {!result.isUncertain && result.disease !== "Healthy" && (
                  <Card className="shadow-xl rounded-2xl border-destructive/20 overflow-hidden animate-scale-in delay-500">
                    <div className="h-1 bg-gradient-to-r from-destructive/60 via-chart-4 to-destructive/60" />
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center gap-2.5 text-foreground">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-destructive/15 to-destructive/5 flex items-center justify-center">
                          <AlertCircle className="w-5 h-5 text-destructive" />
                        </div>
                        When to Consult a Doctor
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-muted-foreground text-sm leading-relaxed">
                        {result.whenToConsultDoctor}
                      </p>
                    </CardContent>
                  </Card>
                )}
              </>
              )
            ) : (
              <Card className="shadow-xl rounded-2xl h-full flex items-center justify-center min-h-[400px] border-dashed border-2 border-border/60">
                <CardContent className="text-center py-12">
                  <div className="w-24 h-24 mx-auto mb-6 rounded-3xl bg-gradient-to-br from-primary/10 to-secondary/10 flex items-center justify-center">
                    <Activity className="w-12 h-12 text-primary/40" />
                  </div>
                  <h3 className="text-xl sm:text-2xl font-bold text-foreground mb-2">
                    No Results Yet
                  </h3>
                  <p className="text-muted-foreground max-w-sm text-sm sm:text-base leading-relaxed">
                    Upload a skin image and click analyze to get your AI-powered prediction and health recommendations.
                  </p>
                  <div className="flex items-center justify-center gap-4 mt-6 text-xs text-muted-foreground/60">
                    <span className="flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5" /> Private
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Activity className="w-3.5 h-3.5" /> AI-Powered
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" /> Instant
                    </span>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
