"use client";

import Link from "next/link";
import { useActionState } from "react";
import { confirmEmailToken, type AuthState } from "@/lib/auth/actions";

const initialState: AuthState = {};

const COPY_BY_TYPE: Record<
  string,
  { title: string; description: string; button: string; pending: string }
> = {
  recovery: {
    title: "Restablecer contraseña",
    description:
      "Haz clic en el botón para validar tu enlace y elegir una contraseña nueva.",
    button: "Continuar para cambiar contraseña",
    pending: "Verificando enlace…",
  },
  signup: {
    title: "Confirmar cuenta",
    description: "Haz clic en el botón para activar tu cuenta en Aesteros.",
    button: "Confirmar mi cuenta",
    pending: "Confirmando cuenta…",
  },
  email: {
    title: "Confirmar correo",
    description: "Haz clic en el botón para completar la verificación de tu correo.",
    button: "Confirmar correo",
    pending: "Verificando…",
  },
};

const DEFAULT_COPY = {
  title: "Verificar enlace",
  description: "Haz clic en el botón para continuar.",
  button: "Continuar",
  pending: "Verificando…",
};

export function ConfirmTokenCard({
  tokenHash,
  type,
  next,
  valid,
}: {
  tokenHash: string;
  type: string;
  next?: string;
  valid: boolean;
}) {
  const [state, action, pending] = useActionState(confirmEmailToken, initialState);
  const copy = COPY_BY_TYPE[type] ?? DEFAULT_COPY;
  const fallbackHref = type === "recovery" ? "/entrar?modo=recuperar" : "/entrar";
  const fallbackLabel =
    type === "recovery" ? "Solicitar un nuevo enlace" : "Volver a entrar";

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#070604] px-4 py-12 text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[540px] w-[540px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(245,166,0,0.18)_0%,rgba(180,100,0,0.06)_42%,transparent_72%)] blur-2xl"
      />

      <div className="relative z-10 w-full max-w-[400px]">
        <div className="rounded-[24px] border border-white/[0.08] bg-[#110f0b]/85 p-8 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-xl">
          <div className="flex items-center gap-2.5">
            <span className="flex items-center gap-1.5" aria-hidden="true">
              <span className="h-3 w-3 rounded-full bg-white" />
              <span className="h-3 w-3 rounded-full bg-[#ff9f0a] shadow-[0_0_14px_3px_rgba(255,159,10,0.65)]" />
            </span>
            <span className="text-[20px] font-semibold tracking-tight text-white">aesteros</span>
          </div>

          <h1 className="mt-5 text-[28px] font-bold leading-tight tracking-tight text-white">
            {copy.title}
          </h1>

          {!valid ? (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200"
            >
              El enlace de verificación está incompleto o no es válido.
            </div>
          ) : state.error ? (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200"
            >
              {state.error}
            </div>
          ) : (
            <p className="mt-3 text-sm leading-relaxed text-white/70">{copy.description}</p>
          )}

          {valid && !state.error ? (
            <form action={action} className="mt-6">
              <input type="hidden" name="token_hash" value={tokenHash} />
              <input type="hidden" name="type" value={type} />
              {next ? <input type="hidden" name="next" value={next} /> : null}
              <button
                type="submit"
                disabled={pending}
                className="h-11 w-full cursor-pointer rounded-full bg-[#ffb000] text-sm font-semibold text-black transition hover:bg-[#ffbe2e] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {pending ? copy.pending : copy.button}
              </button>
            </form>
          ) : null}

          <div className="mt-4">
            <Link
              href={fallbackHref}
              className="flex h-10 w-full items-center justify-center rounded-full border border-white/25 bg-transparent text-sm font-medium text-white transition hover:border-white/50 hover:bg-white/[0.06]"
            >
              {fallbackLabel}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
