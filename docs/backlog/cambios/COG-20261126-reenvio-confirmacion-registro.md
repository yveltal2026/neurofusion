# COG-20261126-reenvio-confirmacion-registro — Detección de correo ya registrado y reenvío de confirmación

- Fecha y responsable: 2026-11-26, Antigravity (sesión solicitada por el propietario).
- Estado del trabajo: implementado localmente.
- Tipo: corrección / mejora.
- Alcance: plataforma principal (requiere adaptación en universidades si cambia el flujo de alta).
- Origen: `yveltal2026/neurofusion`, rama `main`, commit base `4ac9775`.
- Referencias de implementación: pendiente (cambios locales sin commit/PR todavía).
- Dependencias de otros cambios (IDs): `COG-20261120-demo-onboarding-membresia`.

## Problema y comportamiento esperado

1. Cuando Supabase Auth tiene activa la confirmación de correo y protección contra enumeración, `supabase.auth.signUp()` para un correo ya existente responde sin error (`session: null`, `user.identities: []`) y no envía ningún correo. Antes, `signUp()` en `src/lib/auth/actions.ts` mostraba el mensaje de confirmación enviada igualmente.
2. Si el correo de confirmación inicial no llega o se pierde, la pantalla `EntrarScreen` no ofrecía opción para reenviarlo.
3. En clientes como Outlook / Microsoft 365, los escáneres automáticos de enlaces (Safe Links) realizan peticiones `GET` previas al enlace del correo, consumiendo el token de un solo uso antes de que la persona haga clic (`error_code=otp_expired`). Además, si Supabase redirige con `#error=...` en el fragmento hash, `EntrarScreen` no lo mostraba.

Comportamiento esperado:
- Si `data.user` viene con `identities: []`, `signUp()` devuelve un error explícito indicando que ya existe una cuenta con ese correo para iniciar sesión o restablecer contraseña.
- Si el registro queda pendiente de confirmación (`ok: true`, `!data.session`), `EntrarScreen` muestra un botón para reenviar el correo de confirmación mediante la acción de servidor `resendConfirmation` (`supabase.auth.resend({ type: "signup", email })`), con límite de intentos (`rateLimit`) por correo e IP.
- `/auth/confirm` (`src/app/auth/confirm/page.tsx`) recibe `token_hash` y `type` en `GET` sin canjear el token automáticamente; la persona confirma con un botón (`POST` a `confirmEmailToken` → `supabase.auth.verifyOtp`), protegiendo el enlace frente a escáneres automáticos.
- `EntrarScreen` lee `#error` / `#error_code=otp_expired` de `window.location.hash` al montar y muestra un aviso claro.

## Implementación

- `src/lib/auth/actions.ts`:
  - `signUp`: verifica `data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0` para devolver error de cuenta existente; devuelve `ok: true` cuando se envía el correo de confirmación.
  - `resendConfirmation`: nueva Server Action validada con `resetRequestSchema`, protegida con `rateLimit` (3/15 min por correo, 10/15 min por IP), que llama a `supabase.auth.resend({ type: "signup", email, options: { emailRedirectTo } })`.
  - `confirmEmailToken`: nueva Server Action que valida `token_hash` y `type` (`signup`, `recovery`, `email`, `magiclink`, `email_change`) y ejecuta `supabase.auth.verifyOtp` solo tras envío explícito (`POST`), redirigiendo a `/reset-password` si `type === "recovery"` o a `next` (`/projects` por defecto).
- `src/app/auth/confirm/page.tsx` y `src/components/confirm-token-card.tsx`:
  - Pantalla intermedia de verificación en dos pasos, inmune a peticiones `GET` automáticas.
- `src/components/entrar-screen.tsx`:
  - Conecta `resendConfirmation` con `useActionState`, diferencia los avisos de `signUp` y `resendConfirmation`, muestra el control «¿No llegó el correo? Reenviar confirmación» cuando el registro quedó pendiente de confirmación y procesa errores de Supabase en `window.location.hash` (`#error_code=otp_expired`).
- `src/lib/auth/actions.test.ts` y `src/components/entrar-screen.test.tsx`:
  - Pruebas unitarias con Supabase simulado para `identities: []`, registro exitoso, reenvío, límite de intentos, `confirmEmailToken` (`recovery`, `signup`, expirado/inválido), flujo en UI y lectura de `#error_code=otp_expired`.

## Dependencias y configuración

- Ninguna variable nueva ni migración de base de datos.
- En Supabase Dashboard:
  - Configurar un SMTP propio (para evitar límites y bloqueos del SMTP integrado).
  - Configurar **Site URL** con el dominio de producción (evitar `http://localhost:3000`) y agregar `<origen>/auth/callback` y `<origen>/auth/confirm` en **Authentication → URL Configuration → Redirect URLs**.
  - Actualizar las plantillas de correo en **Authentication → Email Templates** (**Confirm signup** y **Reset password**) para usar `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=signup` y `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery` respectivamente.

## Réplica

1. Revisar si la edición destino usa `EntrarScreen` y `signUp` en `src/lib/auth/actions.ts`.
2. Portar únicamente la comprobación de `identities: []` y la acción `resendConfirmation` conservando intactas las validaciones de dominio institucional, acreditación de maestros y bloqueo de autorregistro de alumnos del destino.
3. Ejecutar pruebas unitarias y verificar manualmente con cuentas de prueba en el entorno de destino.

## Compatibilidad universitaria (obligatorio por destino)

- Edición y perfil: plataforma madre (`yveltal2026/neurofusion`, `main`); Anáhuac Mayab sin inspeccionar (`docs/backlog/COMPATIBILIDAD_UNIVERSITARIA.md`).
- Impacto en registro, autenticación, roles, permisos, dominios y altas de alumnos: sí, toca `src/lib/auth/actions.ts` y `src/components/entrar-screen.tsx` (flujo de registro y reenvío de confirmación). No modifica roles ni `handle_new_user()`.
- Adaptación necesaria: en ediciones universitarias debe conservarse el rechazo de correos ajenos a los dominios institucionales autorizados, la acreditación de maestros y la prohibición de autorregistro de alumnos antes de llamar a `signUp` o `resendConfirmation`.
- Acreditación de maestro y dominios autorizados: sin verificar en destino universitario.
- Acceso de alumnos: sin verificar en destino universitario; no se habilita autorregistro.
- Comprobaciones: sin verificar en ediciones universitarias (sin acceso al repositorio universitario).
- Conclusión para el destino: requiere adaptación / sin verificar en universidades.

## Validación y limitaciones

- Validación local en curso/ejecutada con Supabase simulado (`vitest`, `next typegen && tsc --noEmit`, `eslint`); ver resultados en la fila correspondiente de `docs/backlog/ADOPCION.md`.
- Limitación: no se probó contra una instancia real de Supabase ni con envío real de correo SMTP desde este entorno (sin variables de entorno ni credenciales configuradas).

## Recuperación

- Revertir los cambios en `src/lib/auth/actions.ts`, `src/components/entrar-screen.tsx` y las pruebas asociadas. No hay cambios en base de datos ni migraciones que revertir.

## Historial de la ficha

- 2026-11-26: creación e implementación local con pruebas unitarias simuladas.
