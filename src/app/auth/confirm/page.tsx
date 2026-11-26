import { ConfirmTokenCard } from "@/components/confirm-token-card";
import { SetupNotice } from "@/components/setup-notice";
import { isSupabaseConfigured } from "@/lib/env";

const ALLOWED_TYPES = new Set(["signup", "recovery", "email", "magiclink", "email_change"]);

/**
 * Pantalla intermedia de confirmación por correo: no canjea el `token_hash` en GET
 * para evitar que escáneres automáticos (p. ej. Outlook Safe Links) consuman el enlace.
 */
export default async function AuthConfirmPage({ searchParams }: PageProps<"/auth/confirm">) {
  if (!isSupabaseConfigured()) return <SetupNotice />;
  const sp = await searchParams;
  const tokenHash = typeof sp.token_hash === "string" ? sp.token_hash.trim() : "";
  const type = typeof sp.type === "string" ? sp.type.trim() : "";
  const next = typeof sp.next === "string" ? sp.next : undefined;
  const valid = Boolean(tokenHash && ALLOWED_TYPES.has(type));

  return <ConfirmTokenCard tokenHash={tokenHash} type={type} next={next} valid={valid} />;
}
