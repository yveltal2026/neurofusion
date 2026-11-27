"use client";

import Link from "next/link";
import { useActionState, useEffect, useId, useState, useSyncExternalStore } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { useWorkspaceThemeControls } from "@/components/workspace-appearance";
import { changeAccountPassword, type AuthState } from "@/lib/auth/actions";
import {
  isUiSoundEnabled,
  playUiSound,
  setUiSoundEnabled,
  subscribeUiSound,
} from "@/lib/brand-sound";
import { WORKSPACE_THEME_OPTIONS } from "@/lib/workspace-theme";

export function SettingsAppearancePanel() {
  const { theme, selectTheme } = useWorkspaceThemeControls();
  const soundsOn = useSyncExternalStore(
    subscribeUiSound,
    isUiSoundEnabled,
    () => false,
  );

  const toggleSounds = () => {
    const next = !soundsOn;
    setUiSoundEnabled(next);
    if (next) playUiSound("ui-confirmar");
  };

  return (
    <div className="space-y-5">
      <div
        role="group"
        aria-label="Apariencia de la plataforma"
        className="grid gap-2.5 sm:grid-cols-3"
      >
        {WORKSPACE_THEME_OPTIONS.map((option) => {
          const active = theme === option.value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              onClick={() => {
                selectTheme(option.value);
                playUiSound("ui-toque");
              }}
              className={`flex flex-col items-start gap-1 rounded-lg border p-3.5 text-left transition-[border-color,background-color,transform] duration-[var(--duracion-micro)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100 ${
                active
                  ? "border-primary bg-primary/15 text-heading"
                  : "border-border bg-background/60 text-muted hover:border-control hover:text-heading"
              }`}
            >
              <span className="flex w-full items-center justify-between gap-2 text-sm font-bold text-heading">
                <span>{option.label}</span>
                {active ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-primary/40 bg-surface px-2 py-0.5 text-xs font-semibold text-heading">
                    Activo
                  </span>
                ) : null}
              </span>
              <span className="text-xs text-muted">{option.hint}</span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-background/60 p-3.5">
        <div>
          <p className="text-sm font-semibold text-heading">
            Sonidos sutiles de interfaz
          </p>
          <p className="text-xs text-muted">
            Opcional para tu panel de trabajo. Siempre desactivado en vistas para participantes.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={soundsOn}
          onClick={toggleSounds}
          className={`inline-flex min-h-9 items-center gap-2 rounded-full border px-3.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ink ${
            soundsOn
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-surface text-muted hover:text-heading"
          }`}
        >
          <span>{soundsOn ? "Activados" : "Desactivados"}</span>
        </button>
      </div>
    </div>
  );
}

const initialState: AuthState = {};

export function SettingsPasswordForm() {
  const [state, action, pending] = useActionState(changeAccountPassword, initialState);
  const [currentPassword, setCurrentPassword] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [clientError, setClientError] = useState<string | null>(null);
  const errorId = useId();

  useEffect(() => {
    if (state.ok) {
      setCurrentPassword("");
      setPassword("");
      setConfirm("");
      setClientError(null);
    }
  }, [state]);

  const inputType = showPasswords ? "text" : "password";
  const displayedError = clientError ?? state.error;
  const hasError = Boolean(displayedError);

  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (password !== confirm) {
          event.preventDefault();
          setClientError("La nueva contraseña y su confirmación no coinciden.");
          return;
        }
        setClientError(null);
      }}
      className="space-y-4"
    >
      <div className="space-y-1">
        <Field label="Contraseña actual">
          <Input
            type={inputType}
            name="current_password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            aria-invalid={hasError && !clientError ? true : undefined}
            aria-describedby={hasError && !clientError ? errorId : undefined}
            required
            className="sm:max-w-sm"
          />
        </Field>
        <p className="text-xs text-muted">
          ¿Olvidaste tu contraseña actual?{" "}
          <Link
            href="/forgot-password"
            className="inline-flex min-h-11 items-center font-semibold text-accent-ink hover:underline"
          >
            Restablécela por correo
          </Link>
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nueva contraseña" hint="Mínimo 8 caracteres.">
          <Input
            type={inputType}
            name="password"
            autoComplete="new-password"
            minLength={8}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (clientError) setClientError(null);
            }}
            aria-invalid={hasError ? true : undefined}
            aria-describedby={hasError ? errorId : undefined}
            required
          />
        </Field>
        <Field label="Confirmar contraseña">
          <Input
            type={inputType}
            name="confirm"
            autoComplete="new-password"
            minLength={8}
            value={confirm}
            onChange={(e) => {
              setConfirm(e.target.value);
              if (clientError) setClientError(null);
            }}
            aria-invalid={hasError ? true : undefined}
            aria-describedby={hasError ? errorId : undefined}
            required
          />
        </Field>
      </div>

      {displayedError ? (
        <div id={errorId}>
          <Alert tone="error">{displayedError}</Alert>
        </div>
      ) : null}
      {!displayedError && state.message ? <Alert tone="success">{state.message}</Alert> : null}

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Actualizando..." : "Actualizar contraseña"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-pressed={showPasswords}
          onClick={() => setShowPasswords((prev) => !prev)}
        >
          {showPasswords ? "Ocultar contraseñas" : "Mostrar contraseñas"}
        </Button>
      </div>
    </form>
  );
}
