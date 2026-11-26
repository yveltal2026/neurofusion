# COG-20261126-mejoras-demo-ux — Equivalencia de créditos en botones IA, tope de 10 participantes en DEMO, retiro de Journey en análisis visual, Membresía dentro de Ajustes y eliminación de símbolos Mac

- Fecha y responsable: 2026-11-26 · Aesteros / NeuroFusion
- Estado del trabajo: integrado en `main` (migración confirmada por propietario en Supabase; verificación funcional en producción pendiente)
- Tipo: mejora / corrección / datos
- Alcance: Plataforma principal (Aesteros); los ajustes de UI (`NewVisualStudyForm`, `Ctrl + K`, costos en botones cuando aplique) son compartibles respetando el contrato universitario
- Origen: `yveltal2026/neurofusion`, rama `main`, base `4ac9775`
- Referencias de implementación: commit en `main` (posterior a `4ac9775`)
- Dependencias de otros cambios (IDs): `COG-20261120-demo-onboarding-membresia`, `COG-20261119-imagen-web-separada`

## Problema y comportamiento esperado

1. **Equivalencia de créditos visible en acciones IA**: los usuarios DEMO no veían cuántos créditos cuesta cada acción antes de ejecutarla. Ahora cada botón de acción con IA muestra su costo (`· X créditos` desde `CREDIT_COSTS`), y el botón de análisis por lote calcula el total (`N × 5 créditos`).
2. **Tope de 10 participantes en DEMO**: se reduce el límite máximo de participantes por estudio en plan `demo` de `15` a `10` (aplica a Eyetracking, Encuestas, IAT, Variantes y Web Eyetracking, tanto en `quotas.ts` como en los RPCs `claim_session` y `claim_battery_session`).
3. **Retiro de Journey en Análisis visual con IA**: `NewVisualStudyForm` aún mostraba el selector entre *Piezas gráficas* y *Journey web + IFD* aunque el análisis web se separó en `web_visual`. Ahora el formulario de creación de Análisis visual con IA crea directamente estudios de piezas gráficas (`mode: "pieces"`).
4. **Membresía dentro de Ajustes de usuario**: se retira la entrada *Membresía* del menú lateral (`WorkspaceNav`) y se integra `MembershipHub` dentro de `/settings#membresia`. El badge compacto inferior (`PlanCreditBadge`) permanece como acceso directo a `/settings#membresia`, y `/membresia` redirige a `/settings#membresia`.
5. **Símbolos de Mac en atajos**: se reemplaza `Ctrl/⌘ K` por `Ctrl + K` en los buscadores de proyectos y estudios.

## Implementación

- Límites y migración:
  - `src/lib/plans/quotas.ts` (`maxResponsesPerStudy: 10` en `demo`)
  - `supabase/migrations/20261126000000_demo_max_responses_10.sql` (`claim_session` y `claim_battery_session`)
  - `src/lib/onboarding/missions.ts`
- Costo en botones IA:
  - `src/components/run-analysis-form.tsx`
  - `src/tools/reports/ui/GenerateReportForm.tsx`
  - `src/tools/visual/ui/forms.tsx`
  - `src/tools/visual/ui/asset-analysis-batch.tsx`
  - `src/tools/seo/ui/forms.tsx`
  - `src/tools/iat/wizard/StartGate.tsx`
- Retiro de Journey en creación de Análisis visual:
  - `src/tools/visual/ui/new-study-form.tsx`
  - `src/app/(app)/projects/[id]/studies/new/visual/page.tsx`
- Membresía dentro de Ajustes y menú lateral:
  - `src/components/workspace-nav.tsx`
  - `src/components/plan-credit-badge.tsx`
  - `src/components/membership/membership-hub.tsx`
  - `src/app/(app)/settings/page.tsx`
  - `src/app/(app)/membresia/page.tsx`
  - `src/app/(app)/membresia/actions.ts`, `src/lib/onboarding/actions.ts`, `src/app/(app)/projects/page.tsx`, `src/app/(app)/studies/[id]/actions.ts`, `src/lib/plans/server.ts`
- Atajo de búsqueda sin símbolo Mac:
  - `src/components/study-gallery.tsx`
  - `src/components/project-list.tsx`
- Pruebas actualizadas:
  - `src/lib/plans/quotas.test.ts`, `src/lib/plans/rls-audit.test.ts`, `src/components/membership/membership-hub.test.tsx`, `src/tools/reports/ui/GenerateReportForm.test.tsx`, `src/tools/reports/ui/StudyReportView.test.tsx`, `src/tools/visual/ui/asset-analysis-batch.test.tsx`, `src/tools/iat/wizard/Wizard.test.tsx`

## Dependencias y configuración

- Aplicar la migración `supabase/migrations/20261126000000_demo_max_responses_10.sql` en Supabase antes o junto con el despliegue para que el tope de 10 respuestas en `claim_session` y `claim_battery_session` aplique en base de datos.

## Réplica

Pendiente de generar commits/PR. Al portar a ediciones universitarias, verificar si usan sistema de créditos/membresía (`COG-20261120-demo-onboarding-membresia`) y omitir o adaptar la parte de cuotas DEMO si no aplica.

## Compatibilidad universitaria (obligatorio por destino)

- Edición y perfil: Plataforma principal Aesteros (`yveltal2026/neurofusion`, `main`); ediciones universitarias conservan acceso exclusivo de maestros por correo institucional acreditado y sin autorregistro de alumnos (`docs/backlog/COMPATIBILIDAD_UNIVERSITARIA.md`).
- Impacto en registro, autenticación, roles, permisos, dominios y altas de alumnos: **no** — no modifica `/entrar`, `handle_new_user()`, roles ni reglas de acceso.
- Adaptación necesaria: en destinos sin sistema de membresía/créditos DEMO, portar únicamente el retiro de Journey en `NewVisualStudyForm` y el cambio `Ctrl + K`.
- Acreditación de maestro y dominios autorizados: no aplica (sin cambios en autenticación).
- Acceso de alumnos: sin cambios.
- Comprobaciones: sin verificar en destino universitario.
- Conclusión para el destino: requiere adaptación selectiva si el destino no adopta créditos DEMO; sin impacto en autenticación/roles.

## Validación y limitaciones

- `npm run typecheck` (`next typegen && tsc --noEmit`): correcto (0 errores).
- `npx eslint` sobre los archivos modificados nuevos/editados (salvo `project-list.tsx` y `study-gallery.tsx` que conservan errores preexistentes de `react-hooks/set-state-in-effect`): correcto (0 errores).
- Vitest focal (`11` archivos, `37` pruebas en `src/lib/plans/`, `src/lib/onboarding/`, `src/tools/reports/ui/`, `src/tools/visual/ui/asset-analysis-batch.test.tsx`, `src/tools/iat/wizard/Wizard.test.tsx`, `src/components/membership/`, `src/components/study-gallery.test.tsx`, `src/components/onboarding/`): `37/37` pasaron.
- Pendiente: aplicar `supabase/migrations/20261126000000_demo_max_responses_10.sql` en Supabase y verificar flujo en navegador/producción. Ver fila en `docs/backlog/ADOPCION.md`.

## Recuperación

- Revertir el código con `git revert`; para restaurar el tope de 15 respuestas en Supabase, volver a ejecutar la definición de `claim_session` de `20261120000000_demo_onboarding_credits.sql`.

## Historial de la ficha

- 2026-11-26: creación, implementación local, validación y merge en `main` (`6cef71c`); ajuste en `src/app/(app)/settings/page.tsx` para usar todo el ancho disponible (`08b2ab8`); corrección de superposición de tabs en pantalla completa mediante `createPortal` en `src/tools/visual/ui/attention-viewer.tsx` (para `visual` y `web_visual`) y ajuste de columnas/tipografía en el selector de tema de `src/components/workspace-appearance.tsx`.
