// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  UI_SOUND_STORAGE_KEY,
  isParticipantRoute,
  isUiSoundEnabled,
  playUiSound,
  setUiSoundEnabled,
} from "./brand-sound";

describe("brand-sound", () => {
  afterEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it("permanece desactivado por defecto y respeta la preferencia guardada", () => {
    expect(isUiSoundEnabled()).toBe(false);
    setUiSoundEnabled(true);
    expect(window.localStorage.getItem(UI_SOUND_STORAGE_KEY)).toBe("on");
    expect(isUiSoundEnabled()).toBe(true);
    setUiSoundEnabled(false);
    expect(isUiSoundEnabled()).toBe(false);
  });

  it("identifica rutas de participantes (/s/* y /b/*) para mantener silencio estricto", () => {
    expect(isParticipantRoute("/s/abc123")).toBe(true);
    expect(isParticipantRoute("/b/bat-1")).toBe(true);
    expect(isParticipantRoute("/studies/st-1")).toBe(false);
    expect(isParticipantRoute("/settings")).toBe(false);
  });

  it("no reproduce sonido en rutas de participantes aunque el usuario lo haya activado", () => {
    setUiSoundEnabled(true);
    const playSpy = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal(
      "Audio",
      vi.fn().mockImplementation(function MockAudio() {
        return { volume: 1, play: playSpy };
      }),
    );

    window.history.pushState({}, "", "/s/token-demo");
    playUiSound("ui-confirmar");
    expect(playSpy).not.toHaveBeenCalled();

    window.history.pushState({}, "", "/studies/123");
    playUiSound("ui-confirmar");
    expect(playSpy).toHaveBeenCalledTimes(1);
  });
});
