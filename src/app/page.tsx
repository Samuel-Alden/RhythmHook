"use client";

import dynamic from "next/dynamic";

const WebcamPose = dynamic(() => import("@/components/WebcamPose"), { ssr: false });

export default function Home() {
  return (
    <main className="min-h-screen bg-black flex flex-col items-center justify-center gap-8 p-8">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-white tracking-tight">
          Rhythm<span className="text-violet-400">Hook</span>
        </h1>
        <p className="mt-2 text-zinc-400 text-sm">
          K-pop dance scorer — powered by AI pose estimation
        </p>
      </div>
      <WebcamPose />
    </main>
  );
}
