import type { Metadata } from "next";
import { EmbedEyeTrackerClient } from "./EmbedEyeTrackerClient";

export const metadata: Metadata = {
  title: "Rastreador ocular",
  robots: { index: false, follow: false },
};

export default function EmbedEyetrackPage() {
  return <EmbedEyeTrackerClient />;
}
