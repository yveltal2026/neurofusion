"use client";

import dynamic from "next/dynamic";

const EmbedEyeTracker = dynamic(
  () => import("@/tools/web-eyetracking/runner/EmbedEyeTracker").then((m) => m.EmbedEyeTracker),
  { ssr: false },
);

export function EmbedEyeTrackerClient() {
  return <EmbedEyeTracker />;
}
