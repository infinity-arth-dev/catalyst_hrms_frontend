"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Camera,
  Check,
  Loader2,
  MapPin,
  RefreshCw,
  RotateCcw,
  SwitchCamera,
  X,
} from "lucide-react";
import imageCompression from "browser-image-compression";
import toast from "react-hot-toast";

interface FieldPhotoCaptureModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCaptureConfirm: (file: File, previewUrl: string) => void;
  latitude?: number | null;
  longitude?: number | null;
  employeeName?: string;
  employeeCode?: string;
}

export default function FieldPhotoCaptureModal({
  isOpen,
  onClose,
  onCaptureConfirm,
  latitude,
  longitude,
  employeeName,
  employeeCode,
}: FieldPhotoCaptureModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [facingMode, setFacingMode] = useState<"environment" | "user">(
    "environment"
  );
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [capturedFile, setCapturedFile] = useState<File | null>(null);
  const [capturedPreview, setCapturedPreview] = useState<string | null>(null);
  const [addressLabel, setAddressLabel] = useState<string>("");

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraReady(false);
  }, []);

  const startCamera = useCallback(
    async (preferredMode: "environment" | "user") => {
      stopCamera();
      setCameraError(null);
      setCameraReady(false);

      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError("Camera is not supported in this browser.");
        return;
      }

      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: preferredMode },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
            audio: false,
          });
        } catch {
          // Fallback to any available camera (e.g., laptop webcam)
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => {
            videoRef.current?.play().catch(() => {});
            setCameraReady(true);
          };
        }
      } catch (err: any) {
        console.error("Camera error:", err);
        setCameraError(
          "Camera permission denied or camera unavailable. Please allow camera access."
        );
      }
    },
    [stopCamera]
  );

  // Reverse geocode coordinates (best-effort) so the photo stamp shows a readable place
  useEffect(() => {
    if (!isOpen || latitude == null || longitude == null) return;
    let active = true;
    setAddressLabel("");

    const controller = new AbortController();
    fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`,
      {
        signal: controller.signal,
        headers: { Accept: "application/json" },
      }
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        const addr = data.address || {};
        const parts = [
          addr.suburb || addr.neighbourhood || addr.road,
          addr.city || addr.town || addr.village || addr.state_district,
          addr.state,
          addr.postcode,
        ].filter(Boolean);
        setAddressLabel(parts.join(", ") || data.display_name || "");
      })
      .catch(() => {
        // Ignore reverse geocode failures; GPS coordinates will still be stamped
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [isOpen, latitude, longitude]);

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      setCapturedFile(null);
      setCapturedPreview((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      setCameraError(null);
      return;
    }

    if (!capturedPreview) {
      startCamera(facingMode);
    }

    return () => {
      stopCamera();
    };
  }, [isOpen, facingMode, capturedPreview, startCamera, stopCamera]);

  const handleSwitchCamera = () => {
    setFacingMode((prev) => (prev === "environment" ? "user" : "environment"));
  };

  const handleCapture = async () => {
    if (!videoRef.current || !cameraReady) return;
    if (latitude == null || longitude == null) {
      toast.error("GPS location not available. Please wait or refresh GPS.");
      return;
    }

    setIsCapturing(true);
    try {
      const video = videoRef.current;
      const vw = video.videoWidth || 1280;
      const vh = video.videoHeight || 720;

      const canvas = document.createElement("canvas");
      canvas.width = vw;
      canvas.height = vh;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas context unavailable");

      // 1. Draw live camera frame
      ctx.drawImage(video, 0, 0, vw, vh);

      // 2. Draw Location & Timestamp Stamp Banner at bottom
      const pad = Math.max(16, Math.round(vw * 0.02));
      const lineH = Math.max(18, Math.round(vw * 0.022));
      const hasAddress = Boolean(addressLabel);
      const bannerH = pad * 2 + lineH * (hasAddress ? 4 : 3);

      ctx.fillStyle = "rgba(10, 18, 35, 0.78)";
      ctx.fillRect(0, vh - bannerH, vw, bannerH);

      // Accent top border on stamp
      ctx.fillStyle = "#10B981";
      ctx.fillRect(0, vh - bannerH, vw, 4);

      const nowStr = new Date().toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });

      const titleFontSize = Math.max(14, Math.round(vw * 0.017));
      const bodyFontSize = Math.max(12, Math.round(vw * 0.0145));

      let y = vh - bannerH + pad + titleFontSize;
      ctx.fillStyle = "#34D399";
      ctx.font = `bold ${titleFontSize}px sans-serif`;
      const empLabel = [employeeName, employeeCode].filter(Boolean).join(" • ");
      ctx.fillText(
        `FIELD CHECK-IN${empLabel ? `  |  ${empLabel}` : ""}`,
        pad,
        y
      );

      ctx.fillStyle = "#FFFFFF";
      ctx.font = `600 ${bodyFontSize}px sans-serif`;
      if (hasAddress) {
        y += lineH;
        const maxChars = 75;
        const trimmedAddr =
          addressLabel.length > maxChars
            ? `${addressLabel.slice(0, maxChars - 3)}...`
            : addressLabel;
        ctx.fillText(`Loc: ${trimmedAddr}`, pad, y);
      }

      y += lineH;
      ctx.fillText(
        `GPS: ${latitude.toFixed(6)}, ${longitude.toFixed(6)}`,
        pad,
        y
      );

      y += lineH;
      ctx.fillStyle = "#D1D5DB";
      ctx.font = `${bodyFontSize}px sans-serif`;
      ctx.fillText(`Time: ${nowStr}`, pad, y);

      // 3. Export & compress aggressively (~100 KB max) to minimize Cloudinary storage
      const rawBlob: Blob = await new Promise((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error("Image capture failed"))),
          "image/jpeg",
          0.75
        );
      });

      const rawFile = new File([rawBlob], `field-checkin-${Date.now()}.jpg`, {
        type: "image/jpeg",
      });

      let finalFile = rawFile;
      try {
        const compressedBlob = await imageCompression(rawFile, {
          maxSizeMB: 0.1,
          maxWidthOrHeight: 960,
          initialQuality: 0.72,
          useWebWorker: true,
        });
        finalFile = new File([compressedBlob], rawFile.name, {
          type: "image/jpeg",
        });
      } catch {
        // Use rawFile if compression fails
      }

      const previewUrl = URL.createObjectURL(finalFile);
      stopCamera();
      setCapturedFile(finalFile);
      setCapturedPreview(previewUrl);
    } catch (err) {
      console.error("Failed to capture photo:", err);
      toast.error("Failed to capture photo. Please try again.");
    } finally {
      setIsCapturing(false);
    }
  };

  const handleRetake = () => {
    setCapturedFile(null);
    setCapturedPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  };

  const handleConfirm = () => {
    if (!capturedFile || !capturedPreview) return;
    const confirmedPreviewUrl = URL.createObjectURL(capturedFile);
    onCaptureConfirm(capturedFile, confirmedPreviewUrl);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />

          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 16 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 16 }}
            className="relative z-10 w-full max-w-lg bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-800 overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-brand-green/10 text-brand-green flex items-center justify-center">
                  <Camera size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Live Field Photo
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Location & timestamp are stamped automatically
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-full text-gray-400 hover:text-gray-700 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Camera / Preview Area */}
            <div className="p-5 space-y-4">
              <div className="relative w-full aspect-[4/3] bg-black rounded-xl overflow-hidden flex items-center justify-center">
                {capturedPreview ? (
                  <img
                    src={capturedPreview}
                    alt="Captured field check-in"
                    className="w-full h-full object-contain bg-black"
                  />
                ) : cameraError ? (
                  <div className="p-6 text-center space-y-3">
                    <p className="text-sm text-red-400 font-medium">
                      {cameraError}
                    </p>
                    <button
                      type="button"
                      onClick={() => startCamera(facingMode)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer"
                    >
                      <RefreshCw size={14} /> Retry Camera
                    </button>
                  </div>
                ) : (
                  <>
                    <video
                      ref={videoRef}
                      playsInline
                      muted
                      autoPlay
                      className="w-full h-full object-cover"
                    />
                    {!cameraReady && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 text-white gap-2">
                        <Loader2 size={24} className="animate-spin" />
                        <span className="text-xs">Starting camera...</span>
                      </div>
                    )}
                    {/* Live GPS overlay */}
                    {latitude != null && longitude != null && (
                      <div className="absolute bottom-2.5 left-2.5 right-2.5 bg-black/65 backdrop-blur-xs text-white text-[11px] px-3 py-2 rounded-lg flex items-start gap-2">
                        <MapPin
                          size={14}
                          className="text-emerald-400 shrink-0 mt-0.5"
                        />
                        <div className="leading-snug">
                          {addressLabel && (
                            <p className="font-medium line-clamp-1">
                              {addressLabel}
                            </p>
                          )}
                          <p className="text-gray-300 font-mono">
                            {latitude.toFixed(5)}, {longitude.toFixed(5)}
                          </p>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Action Controls */}
              {!capturedPreview ? (
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={handleSwitchCamera}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors cursor-pointer"
                  >
                    <SwitchCamera size={16} />
                    <span>Switch Camera</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCapture}
                    disabled={!cameraReady || isCapturing || latitude == null}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-brand-blue hover:bg-brand-blue/90 disabled:opacity-50 text-white text-sm font-bold transition-colors cursor-pointer"
                  >
                    {isCapturing ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        <span>Capturing...</span>
                      </>
                    ) : (
                      <>
                        <Camera size={16} />
                        <span>Capture Photo</span>
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={handleRetake}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors cursor-pointer"
                  >
                    <RotateCcw size={16} />
                    <span>Retake</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleConfirm}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold transition-colors cursor-pointer"
                  >
                    <Check size={16} />
                    <span>Use This Photo</span>
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
