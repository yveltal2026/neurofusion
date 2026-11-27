"use client";

export type UiSoundKind =
  | "ui-toque"
  | "ui-confirmar"
  | "ui-listo"
  | "ui-error"
  | "ui-grabando"
  | "ui-aviso";

export const UI_SOUND_STORAGE_KEY = "aesteros.ui-sounds";
const SOUND_EVENT = "aesteros-ui-sound-pref";

const SOUND_PATHS: Record<UiSoundKind, string> = {
  "ui-toque": "/brand/aesteros/sonido/ui-toque.wav",
  "ui-confirmar": "/brand/aesteros/sonido/ui-confirmar.wav",
  "ui-listo": "/brand/aesteros/sonido/ui-listo.wav",
  "ui-error": "/brand/aesteros/sonido/ui-error.wav",
  "ui-grabando": "/brand/aesteros/sonido/ui-grabando.wav",
  "ui-aviso": "/brand/aesteros/sonido/ui-aviso.wav",
};

/**
 * Regla §14 (Calma participante): nunca reproducir sonidos de interfaz
 * dentro de recorridos de participantes (`/s/*` o `/b/*`).
 */
export function isParticipantRoute(pathname?: string): boolean {
  const path =
    pathname ?? (typeof window !== "undefined" ? window.location.pathname : "");
  return path.startsWith("/s/") || path === "/s" || path.startsWith("/b/") || path === "/b";
}

export function isUiSoundEnabled(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(UI_SOUND_STORAGE_KEY) === "on";
  } catch {
    return false;
  }
}

export function subscribeUiSound(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === UI_SOUND_STORAGE_KEY || e.key === null) onChange();
  };
  window.addEventListener(SOUND_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(SOUND_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

export function setUiSoundEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    if (enabled) {
      window.localStorage.setItem(UI_SOUND_STORAGE_KEY, "on");
    } else {
      window.localStorage.removeItem(UI_SOUND_STORAGE_KEY);
    }
    window.dispatchEvent(new CustomEvent(SOUND_EVENT, { detail: enabled }));
  } catch {
    // Almacenamiento bloqueado (navegación privada estricta): permanece desactivado.
  }
}

export function playUiSound(kind: UiSoundKind): void {
  if (typeof window === "undefined" || typeof Audio === "undefined") return;
  if (isParticipantRoute()) return;
  if (!isUiSoundEnabled()) return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

  try {
    const audio = new Audio(SOUND_PATHS[kind]);
    audio.volume = 0.25;
    void audio.play().catch(() => {});
  } catch {
    // Políticas de reproducción automática del navegador: ignorar en silencio.
  }
}
