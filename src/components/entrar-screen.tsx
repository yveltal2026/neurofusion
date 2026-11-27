"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Logo } from "@/components/brand/logo";
import {
  requestPasswordReset,
  resendConfirmation,
  signIn,
  signUp,
  type AuthState,
} from "@/lib/auth/actions";
import { AUDIENCE_OPTIONS } from "@/lib/plans/quotas";

const initialState: AuthState = {};

export function EntrarScreen({
  initialMode = "login",
  next,
  urlError,
  resetOk = false,
}: {
  initialMode?: "login" | "signup" | "reset";
  next?: string;
  urlError?: string;
  resetOk?: boolean;
}) {
  const [mode, setMode] = useState<"login" | "signup" | "reset">(initialMode);
  const [step, setStep] = useState<"email" | "password">("email");
  const [email, setEmail] = useState("");
  const [audienceSegment, setAudienceSegment] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [hashError, setHashError] = useState<string | null>(null);
  const [signupSource, setSignupSource] = useState<"signup" | "resend">("signup");

  const [loginState, loginAction, loginPending] = useActionState(signIn, initialState);
  const [signupState, signupAction, signupPending] = useActionState(signUp, initialState);
  const [resendState, resendAction, resendPending] = useActionState(
    resendConfirmation,
    initialState,
  );
  const [resetState, resetAction, resetPending] = useActionState(requestPasswordReset, initialState);

  const containerRef = useRef<HTMLDivElement>(null);
  const primaryGlowRef = useRef<HTMLDivElement>(null);
  const trailGlowRef = useRef<HTMLDivElement>(null);
  const targetPos = useRef({ x: 0.5, y: 0.5 });
  const primaryPos = useRef({ x: 0.5, y: 0.5 });
  const trailPos = useRef({ x: 0.5, y: 0.5 });

  useEffect(() => {
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
    let rafId = 0;

    const applyTransform = () => {
      const container = containerRef.current;
      if (!container) return;
      const { width, height } = container.getBoundingClientRect();

      if (reducedMotion) {
        primaryPos.current = { ...targetPos.current };
        trailPos.current = { ...targetPos.current };
      } else {
        primaryPos.current.x += (targetPos.current.x - primaryPos.current.x) * 0.14;
        primaryPos.current.y += (targetPos.current.y - primaryPos.current.y) * 0.14;
        trailPos.current.x += (targetPos.current.x - trailPos.current.x) * 0.055;
        trailPos.current.y += (targetPos.current.y - trailPos.current.y) * 0.055;
      }

      if (primaryGlowRef.current) {
        primaryGlowRef.current.style.transform = `translate3d(${primaryPos.current.x * width}px, ${primaryPos.current.y * height}px, 0) translate(-50%, -50%)`;
      }
      if (trailGlowRef.current) {
        trailGlowRef.current.style.transform = `translate3d(${trailPos.current.x * width}px, ${trailPos.current.y * height}px, 0) translate(-50%, -50%)`;
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(applyTransform);
      }
    };

    rafId = window.requestAnimationFrame(applyTransform);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    targetPos.current = {
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
    };
  }

  const isLogin = mode === "login";
  const isSignup = mode === "signup";
  const isReset = mode === "reset";
  const activeSignupState = signupSource === "resend" ? resendState : signupState;
  const activeState = isLogin ? loginState : isSignup ? activeSignupState : resetState;
  const pending = isLogin ? loginPending : isSignup ? signupPending : resetPending;

  function handleEmailContinue(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setEmailError("Ingresa un correo electrónico válido.");
      return;
    }
    setEmailError(null);
    setEmail(trimmed);
    setStep("password");
  }

  useEffect(() => {
    const rawHash = window.location.hash;
    if (!rawHash || rawHash.length < 2) return;
    const params = new URLSearchParams(rawHash.slice(1));
    const code = params.get("error_code");
    const err = params.get("error");
    if (!code && !err) return;
    const message =
      code === "otp_expired" || err === "access_denied"
        ? "El enlace de tu correo ya venció o fue usado. Solicita uno nuevo."
        : "No se pudo validar el enlace del correo. Solicita uno nuevo e inténtalo otra vez.";
    window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
    const id = window.setTimeout(() => setHashError(message), 0);
    return () => window.clearTimeout(id);
  }, []);

  function switchMode(target: "login" | "signup" | "reset") {
    setMode(target);
    setEmailError(null);
    setHashError(null);
    setSignupSource("signup");
    if (target === "login") setStep("email");
  }

  const errorMessage =
    emailError ??
    activeState.error ??
    hashError ??
    (urlError === "config"
      ? "Falta configurar Supabase (.env.local) para autenticar usuarios."
      : urlError
        ? "No se pudo completar el inicio de sesión. Inténtalo de nuevo."
        : null);

  const statusMessage =
    activeState.message ??
    (resetOk && isLogin
      ? "Tu contraseña se actualizó correctamente. Ya puedes iniciar sesión."
      : null);

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      className="bg-resplandor relative flex min-h-screen w-full items-center justify-center overflow-hidden px-4 py-12 text-foreground"
    >
      {/* Resplandores ambientales base (escala cálida oficial) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[540px] w-[540px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,176,0,0.18)_0%,rgba(255,106,0,0.06)_42%,transparent_72%)] blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(255,176,0,0.14)_0%,transparent_68%)] blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 top-1/3 h-[360px] w-[360px] rounded-full bg-[radial-gradient(circle,rgba(255,106,0,0.08)_0%,transparent_68%)] blur-2xl"
      />

      {/* Mapa de calor interactivo siguiendo el puntero detrás de la tarjeta (escala de calor Aesteros) */}
      <div
        ref={trailGlowRef}
        data-testid="heatmap-trail"
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 z-0 h-[560px] w-[560px] rounded-full bg-[radial-gradient(circle,rgba(255,176,0,0.22)_0%,rgba(255,106,0,0.14)_38%,rgba(138,44,0,0.08)_60%,transparent_75%)] blur-3xl will-change-transform"
      />
      <div
        ref={primaryGlowRef}
        data-testid="heatmap-hotspot"
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 z-0 h-[380px] w-[380px] rounded-full bg-[radial-gradient(circle,rgba(255,247,230,0.34)_0%,rgba(255,176,0,0.26)_32%,rgba(255,106,0,0.14)_56%,transparent_76%)] blur-2xl will-change-transform"
      />

      <div className="relative z-10 w-full max-w-[400px]">
        {/* Punto luminoso flotante superior izquierdo */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -left-10 -top-2 hidden h-1.5 w-1.5 rounded-full bg-primary shadow-[0_0_12px_3px_rgba(255,176,0,0.75)] sm:block"
        />

        <div className="glass-panel rounded-panel p-8 shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
          <Logo width={144} tone="deep" />

          <h1 className="mt-5 text-[32px] font-bold leading-tight tracking-tight text-heading">
            {isLogin ? "Entrar" : isSignup ? "Crear cuenta" : "Restablecer contraseña"}
          </h1>

          {errorMessage ? (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-danger/35 bg-danger/10 px-3.5 py-2.5 text-xs text-danger"
            >
              {errorMessage}
            </div>
          ) : null}

          {statusMessage ? (
            <div
              role="status"
              className="mt-4 rounded-xl border border-success/35 bg-success/10 px-3.5 py-2.5 text-xs text-success"
            >
              {statusMessage}
            </div>
          ) : null}

          {isSignup && (signupState.ok || signupSource === "resend") && email.trim() ? (
            <form
              action={resendAction}
              onSubmit={() => setSignupSource("resend")}
              className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-border bg-surface-muted/40 px-3.5 py-2 text-xs text-muted"
            >
              <input type="hidden" name="email" value={email.trim()} />
              <span>¿No llegó el correo?</span>
              <button
                type="submit"
                disabled={resendPending}
                className="cursor-pointer font-semibold text-primary transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {resendPending ? "Reenviando…" : "Reenviar confirmación"}
              </button>
            </form>
          ) : null}

          {isLogin ? (
            step === "email" ? (
              <form key="login-email-form" onSubmit={handleEmailContinue} className="mt-5 space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="entrar-email"
                    className="block text-xs font-medium text-heading"
                  >
                    Correo institucional o de trabajo
                  </label>
                  <input
                    id="entrar-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nombre@institucion.com"
                    className="h-11 w-full rounded-xl border border-control bg-surface-muted/40 px-3.5 text-sm text-heading placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
                  />
                </div>
                <button
                  type="submit"
                  className="h-11 w-full cursor-pointer rounded-full bg-primary text-sm font-semibold text-primary-foreground transition hover:brightness-95"
                >
                  Continuar
                </button>
              </form>
            ) : (
              <form key="login-password-form" action={loginAction} className="mt-5 space-y-4">
                {next ? <input type="hidden" name="next" value={next} /> : null}
                <input type="hidden" name="email" value={email} />

                <div className="flex items-center justify-between rounded-xl border border-border bg-surface-muted/35 px-3.5 py-2 text-xs">
                  <span className="truncate text-heading">{email}</span>
                  <button
                    type="button"
                    onClick={() => setStep("email")}
                    className="ml-2 shrink-0 cursor-pointer font-medium text-primary hover:underline"
                  >
                    Cambiar
                  </button>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="entrar-password"
                      className="block text-xs font-medium text-heading"
                    >
                      Contraseña
                    </label>
                    <button
                      type="button"
                      onClick={() => switchMode("reset")}
                      className="cursor-pointer text-xs font-medium text-primary hover:underline"
                    >
                      ¿Olvidaste tu contraseña?
                    </button>
                  </div>
                  <input
                    id="entrar-password"
                    name="password"
                    type="password"
                    required
                    minLength={8}
                    autoFocus
                    autoComplete="current-password"
                    placeholder="••••••••"
                    className="h-11 w-full rounded-xl border border-control bg-surface-muted/40 px-3.5 text-sm text-heading placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
                  />
                </div>

                <button
                  type="submit"
                  disabled={pending}
                  className="h-11 w-full cursor-pointer rounded-full bg-primary text-sm font-semibold text-primary-foreground transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {pending ? "Entrando…" : "Entrar"}
                </button>
              </form>
            )
          ) : isSignup ? (
            <form
              key="signup-form"
              action={signupAction}
              onSubmit={() => setSignupSource("signup")}
              className="mt-5 space-y-3.5"
            >
              <p className="rounded-xl border border-primary/30 bg-primary/10 px-3 py-2 text-xs text-accent-ink">
                Cuenta DEMO gratuita: incluye 30 créditos iniciales (+30 al completar tu bienvenida).
              </p>

              <div className="space-y-1.5">
                <label
                  htmlFor="signup-name"
                  className="block text-xs font-medium text-heading"
                >
                  Nombre completo
                </label>
                <input
                  id="signup-name"
                  name="full_name"
                  type="text"
                  autoComplete="name"
                  placeholder="Tu nombre"
                  className="h-11 w-full rounded-xl border border-control bg-surface-muted/40 px-3.5 text-sm text-heading placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="signup-audience"
                  className="block text-xs font-medium text-heading"
                >
                  ¿Qué perfil te describe mejor?
                </label>
                <select
                  id="signup-audience"
                  name="audience_segment"
                  required
                  value={audienceSegment}
                  onChange={(e) => setAudienceSegment(e.target.value)}
                  className="h-11 w-full rounded-xl border border-control bg-surface px-3.5 text-sm text-heading focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
                >
                  <option value="" disabled>
                    Selecciona una opción…
                  </option>
                  {AUDIENCE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {audienceSegment ? (
                  <p className="text-[11px] text-muted">
                    {AUDIENCE_OPTIONS.find((o) => o.value === audienceSegment)?.hint}
                  </p>
                ) : null}
              </div>

              {audienceSegment === "other" ? (
                <div className="space-y-1.5">
                  <label
                    htmlFor="signup-audience-other"
                    className="block text-xs font-medium text-heading"
                  >
                    Cuéntanos cuál es tu perfil (opcional)
                  </label>
                  <input
                    id="signup-audience-other"
                    name="audience_other_detail"
                    type="text"
                    maxLength={120}
                    placeholder="Ej. UX Researcher freelance, startup..."
                    className="h-11 w-full rounded-xl border border-control bg-surface-muted/40 px-3.5 text-sm text-heading placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
                  />
                </div>
              ) : null}

              <div className="space-y-1.5">
                <label
                  htmlFor="signup-organization"
                  className="block text-xs font-medium text-heading"
                >
                  Empresa, agencia o institución (opcional)
                </label>
                <input
                  id="signup-organization"
                  name="declared_organization"
                  type="text"
                  maxLength={120}
                  autoComplete="organization"
                  placeholder="Ej. Universidad, marca o consultora"
                  className="h-11 w-full rounded-xl border border-control bg-surface-muted/40 px-3.5 text-sm text-heading placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="signup-email"
                  className="block text-xs font-medium text-heading"
                >
                  Correo institucional o de trabajo
                </label>
                <input
                  id="signup-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nombre@institucion.com"
                  className="h-11 w-full rounded-xl border border-control bg-surface-muted/40 px-3.5 text-sm text-heading placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="signup-password"
                  className="block text-xs font-medium text-heading"
                >
                  Contraseña
                </label>
                <input
                  id="signup-password"
                  name="password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="Mínimo 8 caracteres"
                  className="h-11 w-full rounded-xl border border-control bg-surface-muted/40 px-3.5 text-sm text-heading placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
                />
              </div>

              <button
                type="submit"
                disabled={pending}
                className="mt-1 h-11 w-full cursor-pointer rounded-full bg-primary text-sm font-semibold text-primary-foreground transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {pending ? "Creando cuenta…" : "Crear cuenta DEMO"}
              </button>
            </form>
          ) : (
            <form key="reset-form" action={resetAction} className="mt-5 space-y-4">
              <p className="text-xs leading-relaxed text-muted">
                Ingresa tu correo y te enviaremos un enlace para crear una contraseña nueva.
              </p>
              <div className="space-y-1.5">
                <label
                  htmlFor="reset-email"
                  className="block text-xs font-medium text-heading"
                >
                  Correo institucional o de trabajo
                </label>
                <input
                  id="reset-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nombre@institucion.com"
                  className="h-11 w-full rounded-xl border border-control bg-surface-muted/40 px-3.5 text-sm text-heading placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
                />
              </div>

              <button
                type="submit"
                disabled={pending}
                className="h-11 w-full cursor-pointer rounded-full bg-primary text-sm font-semibold text-primary-foreground transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {pending ? "Enviando…" : "Enviar enlace de recuperación"}
              </button>
            </form>
          )}

          {/* Botones secundarios: generar nuevo usuario / restablecer contraseña */}
          <div className="mt-3 space-y-2.5">
            {isLogin ? (
              <>
                <button
                  type="button"
                  onClick={() => switchMode("signup")}
                  className="h-10 w-full cursor-pointer rounded-full border border-border bg-transparent text-sm font-medium text-heading transition hover:border-control hover:bg-surface-muted/40"
                >
                  Crear nuevo usuario
                </button>
                {step === "email" ? (
                  <button
                    type="button"
                    onClick={() => switchMode("reset")}
                    className="block w-full cursor-pointer pt-1 text-center text-xs font-medium text-muted transition hover:text-primary"
                  >
                    ¿Olvidaste tu contraseña?
                  </button>
                ) : null}
              </>
            ) : (
              <button
                type="button"
                onClick={() => switchMode("login")}
                className="h-10 w-full cursor-pointer rounded-full border border-border bg-transparent text-sm font-medium text-heading transition hover:border-control hover:bg-surface-muted/40"
              >
                {isReset ? "Volver a entrar" : "Ya tengo cuenta · Entrar"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
