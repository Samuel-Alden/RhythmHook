"use client";

import { useEffect, useRef, useState } from "react";
import { PoseLandmarker, FilesetResolver, DrawingUtils } from "@mediapipe/tasks-vision";

type Status = "idle" | "loading" | "ready" | "detecting" | "error";

export default function WebcamPose() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const landmarkerRef = useRef<PoseLandmarker | null>(null);
  const animFrameRef = useRef<number>(0);
  const [status, setStatus] = useState<Status>("idle");

  async function initPose() {
    setStatus("loading");
    try {
      const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
      );
      landmarkerRef.current = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
          delegate: "GPU",
        },
        runningMode: "VIDEO",
        numPoses: 1,
      });
      setStatus("ready");
    } catch (e) {
      console.error(e);
      setStatus("error");
    }
  }

  async function startCamera() {
    if (!videoRef.current) return;
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: 640, height: 480, facingMode: "user" },
    });
    videoRef.current.srcObject = stream;
    videoRef.current.onloadedmetadata = () => {
      videoRef.current!.play();
      setStatus("detecting");
      detectLoop();
    };
  }

  function detectLoop() {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const landmarker = landmarkerRef.current;
    if (!video || !canvas || !landmarker) return;

    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext("2d")!;
    const drawingUtils = new DrawingUtils(ctx);

    function detect() {
      if (!video || video.readyState < 2) {
        animFrameRef.current = requestAnimationFrame(detect);
        return;
      }

      const results = landmarker!.detectForVideo(video, performance.now());
      ctx.clearRect(0, 0, canvas!.width, canvas!.height);

      for (const landmarks of results.landmarks) {
        drawingUtils.drawConnectors(landmarks, PoseLandmarker.POSE_CONNECTIONS, {
          color: "#a78bfa",
          lineWidth: 2,
        });
        drawingUtils.drawLandmarks(landmarks, {
          color: "#f0abfc",
          lineWidth: 1,
          radius: 3,
        });
      }

      animFrameRef.current = requestAnimationFrame(detect);
    }

    animFrameRef.current = requestAnimationFrame(detect);
  }

  useEffect(() => {
    initPose();
    return () => {
      cancelAnimationFrame(animFrameRef.current);
      const video = videoRef.current;
      if (video?.srcObject) {
        (video.srcObject as MediaStream).getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative w-[640px] h-[480px] rounded-xl overflow-hidden bg-zinc-900 border border-zinc-800">
        {/* Mirror the video so it feels like a mirror, not a camera */}
        <video
          ref={videoRef}
          className="absolute inset-0 w-full h-full object-cover scale-x-[-1]"
          playsInline
          muted
        />
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full scale-x-[-1]"
        />

        {status !== "detecting" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black/70">
            {status === "idle" && null}

            {status === "loading" && (
              <div className="flex flex-col items-center gap-3">
                <div className="w-6 h-6 rounded-full border-2 border-violet-400 border-t-transparent animate-spin" />
                <p className="text-violet-300 text-sm">Loading pose model...</p>
              </div>
            )}

            {status === "ready" && (
              <div className="flex flex-col items-center gap-3">
                <p className="text-zinc-300 text-sm">Model ready! Stand back so your full body is visible.</p>
                <button
                  onClick={startCamera}
                  className="px-6 py-3 rounded-full bg-violet-500 hover:bg-violet-400 active:scale-95 text-white font-semibold transition-all"
                >
                  Start Camera
                </button>
              </div>
            )}

            {status === "error" && (
              <p className="text-red-400 text-sm px-4 text-center">
                Failed to load pose model. Check your internet connection and try refreshing.
              </p>
            )}
          </div>
        )}
      </div>

      {status === "detecting" && (
        <p className="text-violet-400 text-xs tracking-wide">
          Pose detection active — move around!
        </p>
      )}
    </div>
  );
}
