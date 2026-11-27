"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Check, Loader2, RefreshCw, SwitchCamera, X } from "lucide-react";

type Status = "starting" | "live" | "captured" | "error";

/** True when the browser can open a live camera (needs HTTPS or localhost). */
export function canUseLiveCamera() {
  return typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia && window.isSecureContext;
}

/**
 * Full-screen live camera. Opens the back camera on phones and the webcam on
 * laptops. The user presses the shutter, reviews the shot, then confirms.
 */
export function CameraModal({
  open,
  onClose,
  onCapture,
  onFallback,
}: {
  open: boolean;
  onClose: () => void;
  onCapture: (photo: Blob) => void;
  /** Called when the camera can't be opened, so the caller can offer a file upload instead. */
  onFallback: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [status, setStatus] = useState<Status>("starting");
  const [error, setError] = useState<string | null>(null);
  const [facing, setFacing] = useState<"environment" | "user">("environment");
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);
  const [shot, setShot] = useState<{ blob: Blob; url: string } | null>(null);

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const startStream = useCallback(
    async (mode: "environment" | "user") => {
      stopStream();
      setStatus("starting");
      setError(null);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: mode }, width: { ideal: 1920 }, height: { ideal: 1080 } },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        const devices = await navigator.mediaDevices.enumerateDevices();
        setHasMultipleCameras(devices.filter((d) => d.kind === "videoinput").length > 1);
        setStatus("live");
      } catch (e) {
        const name = e instanceof DOMException ? e.name : "";
        setError(
          name === "NotAllowedError"
            ? "Camera permission was blocked. Allow camera access in your browser's address bar, then try again."
            : name === "NotFoundError" || name === "OverconstrainedError"
              ? "No camera was found on this device."
              : name === "NotReadableError"
                ? "The camera is being used by another app. Close it and try again."
                : "Could not open the camera.",
        );
        setStatus("error");
      }
    },
    [stopStream],
  );

  // Open the camera when the modal opens; always release it when it closes.
  useEffect(() => {
    if (!open) return;
    setShot(null);
    startStream(facing);
    return stopStream;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => () => {
    if (shot) URL.revokeObjectURL(shot.url);
  }, [shot]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  function takePhoto() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const maxSide = 1600;
    const scale = Math.min(1, maxSide / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        setShot({ blob, url: URL.createObjectURL(blob) });
        setStatus("captured");
        stopStream();
      },
      "image/jpeg",
      0.85,
    );
  }

  function retake() {
    setShot(null);
    startStream(facing);
  }

  function switchCamera() {
    const next = facing === "environment" ? "user" : "environment";
    setFacing(next);
    startStream(next);
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black" role="dialog" aria-modal="true" aria-label="Take photo">
      {/* Top bar */}
      <div className="flex items-center justify-between px-4 py-3 text-white">
        <button onClick={onClose} className="rounded-full p-2 hover:bg-white/10" aria-label="Close camera">
          <X className="h-6 w-6" />
        </button>
        <span className="font-semibold">{status === "captured" ? "Use this photo?" : "Take parcel photo"}</span>
        {hasMultipleCameras && status === "live" ? (
          <button onClick={switchCamera} className="rounded-full p-2 hover:bg-white/10" aria-label="Switch camera">
            <SwitchCamera className="h-6 w-6" />
          </button>
        ) : (
          <span className="w-10" />
        )}
      </div>

      {/* Viewfinder */}
      <div className="relative flex min-h-0 flex-1 items-center justify-center">
        <video
          ref={videoRef}
          playsInline
          muted
          className={`max-h-full max-w-full ${status === "captured" ? "hidden" : ""} ${
            facing === "user" ? "-scale-x-100" : ""
          }`}
        />
        {shot && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={shot.url} alt="Captured parcel" className="max-h-full max-w-full object-contain" />
        )}
        {status === "starting" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-white/80">
            <Loader2 className="h-10 w-10 animate-spin" />
            Opening camera…
          </div>
        )}
        {status === "error" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-6 text-center text-white">
            <Camera className="h-12 w-12 text-white/50" />
            <p className="max-w-sm">{error}</p>
            <div className="flex flex-wrap justify-center gap-3">
              <button className="btn bg-white text-slate-900 hover:bg-slate-100" onClick={() => startStream(facing)}>
                <RefreshCw className="h-4 w-4" /> Try again
              </button>
              <button className="btn border border-white/40 text-white hover:bg-white/10" onClick={onFallback}>
                Upload a photo instead
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center gap-6 px-4 pb-8 pt-5">
        {status === "captured" ? (
          <>
            <button onClick={retake} className="btn border border-white/40 px-6 py-3 text-base text-white hover:bg-white/10">
              <RefreshCw className="h-5 w-5" /> Retake
            </button>
            <button
              onClick={() => shot && onCapture(shot.blob)}
              className="btn bg-emerald-500 px-6 py-3 text-base text-white hover:bg-emerald-600"
            >
              <Check className="h-5 w-5" /> Use photo
            </button>
          </>
        ) : (
          <button
            onClick={takePhoto}
            disabled={status !== "live"}
            aria-label="Take photo"
            className="grid h-20 w-20 place-items-center rounded-full border-4 border-white/80 transition active:scale-95 disabled:opacity-40"
          >
            <span className="h-16 w-16 rounded-full bg-white" />
          </button>
        )}
      </div>
    </div>
  );
}
