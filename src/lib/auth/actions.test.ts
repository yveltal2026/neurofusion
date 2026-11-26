import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  signUp: vi.fn(),
  resend: vi.fn(),
  verifyOtp: vi.fn(),
}));

vi.mock("next/headers", () => ({
  headers: async () => new Headers({ host: "aesteros.com", "x-forwarded-for": "198.51.100.10" }),
}));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
}));
vi.mock("@/lib/env", () => ({
  isSupabaseConfigured: () => true,
  publicEnv: () => ({ appUrl: "https://aesteros.com" }),
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: {
      signUp: mocks.signUp,
      resend: mocks.resend,
      verifyOtp: mocks.verifyOtp,
    },
  }),
}));

import { confirmEmailToken, resendConfirmation, signUp } from "@/lib/auth/actions";

describe("Registro y reenvío de confirmación (signUp / resendConfirmation)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("reporta cuenta existente cuando Supabase devuelve identities: [] sin error", async () => {
    mocks.signUp.mockResolvedValueOnce({
      data: { user: { id: "u-1", identities: [] }, session: null },
      error: null,
    });

    const fd = new FormData();
    fd.set("email", "existente@ejemplo.com");
    fd.set("password", "Password123!");
    fd.set("audience_segment", "researcher");

    const res = await signUp({}, fd);
    expect(res.ok).toBeUndefined();
    expect(res.error).toBe(
      "Ya existe una cuenta con ese correo. Inicia sesión o restablece tu contraseña.",
    );
  });

  it("devuelve ok: true cuando Supabase crea el usuario pendiente de confirmación", async () => {
    mocks.signUp.mockResolvedValueOnce({
      data: { user: { id: "u-2", identities: [{ id: "id-1" }] }, session: null },
      error: null,
    });

    const fd = new FormData();
    fd.set("email", "nuevo@ejemplo.com");
    fd.set("password", "Password123!");
    fd.set("audience_segment", "researcher");

    const res = await signUp({}, fd);
    expect(res.ok).toBe(true);
    expect(res.message).toBe(
      "Te enviamos un correo para confirmar tu cuenta. Ábrelo y vuelve a iniciar sesión.",
    );
  });

  it("reenvía el correo de confirmación con redirectTo al callback y respeta el límite de intentos", async () => {
    mocks.resend.mockResolvedValue({ error: null });

    const fd = new FormData();
    fd.set("email", "Nuevo@Ejemplo.com");

    const res = await resendConfirmation({}, fd);
    expect(res.ok).toBe(true);
    expect(res.message).toContain("Reenviamos el correo de confirmación");
    expect(mocks.resend).toHaveBeenCalledWith({
      type: "signup",
      email: "nuevo@ejemplo.com",
      options: {
        emailRedirectTo: "https://aesteros.com/auth/callback",
      },
    });

    // 2.º y 3.º intento permitidos; 4.º bloqueado por rate limit.
    await resendConfirmation({}, fd);
    await resendConfirmation({}, fd);
    const limited = await resendConfirmation({}, fd);
    expect(limited.error).toContain("Hiciste varios intentos seguidos");
    expect(mocks.resend).toHaveBeenCalledTimes(3);
  });

  it("traduce errores de rate limit de Supabase al reenviar", async () => {
    mocks.resend.mockResolvedValueOnce({
      error: { code: "over_email_send_rate_limit", status: 429 },
    });

    const fd = new FormData();
    fd.set("email", "otro@ejemplo.com");

    const res = await resendConfirmation({}, fd);
    expect(res.error).toContain("límite de correos");
  });

  it("canjea token_hash de recuperación vía POST y redirige a /reset-password", async () => {
    mocks.verifyOtp.mockResolvedValueOnce({ error: null });

    const fd = new FormData();
    fd.set("token_hash", "hash-123");
    fd.set("type", "recovery");

    await expect(confirmEmailToken({}, fd)).rejects.toThrow("NEXT_REDIRECT:/reset-password");
    expect(mocks.verifyOtp).toHaveBeenCalledWith({
      token_hash: "hash-123",
      type: "recovery",
    });
  });

  it("canjea token_hash de signup vía POST y redirige a /projects", async () => {
    mocks.verifyOtp.mockResolvedValueOnce({ error: null });

    const fd = new FormData();
    fd.set("token_hash", "hash-456");
    fd.set("type", "signup");

    await expect(confirmEmailToken({}, fd)).rejects.toThrow("NEXT_REDIRECT:/projects");
  });

  it("muestra error claro si confirmEmailToken falla o faltan parámetros", async () => {
    const invalidFd = new FormData();
    invalidFd.set("token_hash", "");
    invalidFd.set("type", "invalid");
    const invalidRes = await confirmEmailToken({}, invalidFd);
    expect(invalidRes.error).toContain("incompleto o no es válido");
    expect(mocks.verifyOtp).not.toHaveBeenCalled();

    mocks.verifyOtp.mockResolvedValueOnce({
      error: { code: "otp_expired", status: 403 },
    });
    const expiredFd = new FormData();
    expiredFd.set("token_hash", "hash-exp");
    expiredFd.set("type", "recovery");
    const expiredRes = await confirmEmailToken({}, expiredFd);
    expect(expiredRes.error).toContain("ya venció o ya fue utilizado");
  });
});
