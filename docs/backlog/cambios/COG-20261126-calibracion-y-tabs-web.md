# COG-20261126-calibracion-y-tabs-web — Calibración webcam en Eyetracking Web y vistas de Datos/Análisis

- Fecha y responsable: 2026-11-26.
- Estado del trabajo: integrado en `main`.
- Tipo: corrección.
- Alcance: compartido.
- Origen: `yveltal2026/neurofusion`, rama `main`, commit base `d3847b2`.
- Referencias de implementación: integración en rama `main` (sobre `d3847b2`; despliegue pendiente).
- Dependencias de otros cambios (IDs): `COG-20261119-eyetracking-web`, `COG-20261119-imagen-web-separada`.

## Problema y comportamiento esperado

1. **Falta de calibración en Eyetracking Web (`web_eyetracking`)**: al iniciar un estudio web en `/s/[token]`, el runner pasaba directo de consentimiento a la ejecución (o redireccionaba al sitio en vivo) sin abrir cámara ni ejecutar calibración de 5 o 9 puntos, registrando `mousemove` como si fuera mirada.
   - **Comportamiento final**:
     - En modo `no_code_captures` y en vista previa (`?preview=1`), el participante completa ajuste de pantalla, apertura de cámara, comprobación de iluminación/rostro, calibración de 5 o 9 puntos (`fitCalibration`), validación independiente y seguimiento ocular calibrado continuo (`kind: "gaze"`).
     - En modo `live_snippet`, `/api/embed/web-eyetrack.js` monta el rastreador de Aesteros (`/embed/eyetrack` en iframe con `allow="camera *"`) para ejecutar calibración de 5 o 9 puntos, validación de precisión y captura real de mirada calibrada sobre el sitio objetivo sin registrar `mousemove` como mirada.
     - `/api/embed/*` y `/embed/*` quedan excluidos del proxy de autenticación en `src/proxy.ts`.
2. **Enlaces rotos en barra lateral (`Datos` y `Análisis` en estudios web)**: `studyTabsVariant` en `src/components/study-tabs.tsx` no contemplaba `web_eyetracking` ni `web_visual`, cayendo en el variante `iat` por defecto (`Resumen`, `Datos`, `Análisis`), cuyas rutas devolvían `404` (`notFound()`) al exigir `tool_type === 'iat'`.
   - **Comportamiento final**:
     - `web_visual` usa las pestañas `pieces` (`Piezas`, `Comparativa`, `Informe`, `Ajustes`).
     - `web_eyetracking` usa las pestañas `web_eye` (`Resumen`, `Datos`, `Análisis`, `Ajustes`) y las rutas `/studies/[id]/data`, `/studies/[id]/analysis` y `/api/studies/[id]/export/web_eyetracking` muestran sesiones, calidad de calibración, exclusión de sesiones, métricas por paso, mapas de calor normalizados y exportación CSV.

## Implementación

- `src/lab/eyetracking/calibration.ts`: soporte opcional de `minPoints = 5 | 9` en `fitCalibration` y ajuste en `assessFixation` para tolerar latencia de inferencia hasta `350 ms`, dispersión `0.085` y deriva `0.06` acorde al jitter natural de WebEyeTrack (manteniendo rechazo de sacádicos, pérdida de rostro y saturación).
- `src/lab/eyetracking/EyeTrackingLab.tsx` y `src/tools/web-eyetracking/runner/WebEyeCaptureRunner.tsx`: ventana de respaldo centrada en la fijación previa/alrededor del clic (`dotShownAtRef`) cuando la ventana posterior al clic falla por parpadeo o movimiento al soltar el clic, y hasta 3 reubicaciones de puntos saturados.
- `src/tools/visual/video/VideoStudyRunner.tsx`: bloqueo de propagación de clics hacia `WebEyeTrackProxy` (`document.addEventListener("click", stopPropagation)`), buffers in-place sin copias de 4 000 elementos por frame, bucle de reintento con ventana previa al clic, manejo de puntos saturados (`moveSaturatedTarget`) y pantalla `calib-failed` para recalibrar conservando la cámara activa.
- `src/tools/web-eyetracking/engine/calibration.ts`: `webCalibrationGrid`, `webValidationTargets` y `webCalibrationValidationSchema`.
- `src/tools/web-eyetracking/runner/WebEyeParticipantRunner.tsx`, `EmbedEyeTracker.tsx`: flujo completo de calibración/validación/mirada webcam y bridge en iframe.
- `src/app/embed/eyetrack/page.tsx`, `EmbedEyeTrackerClient.tsx`, `src/app/api/embed/web-eyetrack.js/route.ts`, `src/proxy.ts`: iframe público de rastreo reposicionado por CSS sin re-parentar en el DOM (evita recargar la cámara al iniciar calibración), sondeo + manejo de saturación en puntos y script embebible con calibración y validación en sitio en vivo.
- `src/components/study-tabs.tsx`: variante `web_eye` para `web_eyetracking` y `pieces` para `web_visual`.
- `src/tools/web-eyetracking/results/load.ts`, `ui/data-view.tsx`, `ui/analysis-view.tsx`, `ui/overview.tsx`: vistas reales de Datos y Análisis + ajustes y vista previa en Resumen.
- `src/app/(app)/studies/[id]/data/page.tsx`, `analysis/page.tsx`, `actions.ts`, `src/app/api/studies/[id]/export/[kind]/route.ts`: soporte de `web_eyetracking`.

## Dependencias y configuración

- Migraciones SQL: ninguna nueva (reutiliza `20261119010000_web_eyetracking.sql`).
- Variables de entorno nuevas: ninguna.

## Réplica

1. Verificar que `supabase/migrations/20261119010000_web_eyetracking.sql` ya esté aplicada en el destino.
2. Incorporar los commits de implementación cuando se integren en `main`.
3. Ejecutar `npm run typecheck`, `npm run lint` y `npm test`.
4. Verificar manualmente con cámara real los modos de Eyetracking Web (`no_code_captures` y `live_snippet`), imagen estática y video, además de la navegación lateral (`Datos`, `Análisis`, `Ajustes`) en estudios `web_eyetracking` y `web_visual`.

## Compatibilidad universitaria (obligatorio por destino)

- Edición y perfil: plataforma principal (`yveltal2026/neurofusion`, `main`). Reglas en `docs/backlog/COMPATIBILIDAD_UNIVERSITARIA.md`.
- Impacto en registro, autenticación, roles, permisos, dominios y altas de alumnos: no. Sólo excluye las rutas públicas de embebido `/api/embed/*` y `/embed/*` en `src/proxy.ts` (que no acceden a cuentas, roles ni BD de usuarios) y añade vistas protegidas por `requireUser()` + RLS existente para investigadores.
- Adaptación necesaria: ninguna en autenticación/roles.
- Acreditación de maestro y dominios autorizados: no aplica.
- Acceso de alumnos: no aplica (los participantes entran por liga mágica anónima sin cuenta).
- Comprobaciones: revisión de diff sin cambios en `src/lib/auth/*` ni `src/app/(auth)/*`.
- Conclusión para el destino: compatible e integrado en plataforma madre (`main`); Anáhuac Mayab y otras universidades sin verificar hasta aplicar en su repositorio.

## Validación y limitaciones

- Comandos ejecutados:
  - `npm run typecheck` (`next typegen && tsc --noEmit`): aprobado (0 errores).
  - `npx eslint` sobre los archivos modificados y añadidos (`calibration.ts`, `EyeTrackingLab.tsx`, `VideoStudyRunner.tsx`, `src/tools/web-eyetracking`, `src/app/api/embed/web-eyetrack.js/route.ts`, `src/app/embed`, `src/components/study-tabs.tsx`, `src/proxy.ts`, etc.): aprobado (0 errores, 0 advertencias).
  - `npx vitest run src/lab/eyetracking/calibration.test.ts src/lab/eyetracking/EyeTrackingLab.test.tsx src/tools/visual/video/VideoStudyRunner.test.tsx src/tools/web-eyetracking`: 6 archivos, 55 pruebas aprobadas.
  - `npx vitest run src/components/study-tabs.test.tsx src/proxy.test.ts src/app/s/[token]/page.test.tsx`: 3 archivos, 12 pruebas aprobadas.
- Limitaciones: pruebas en navegador con cámara física, Supabase real y sitio externo real con `<script>` embebido pendientes; el modo `live_snippet` requiere que el sitio externo no bloquee `camera` mediante cabecera restrictiva `Permissions-Policy: camera=()`. Ver fila en `docs/backlog/ADOPCION.md`.

## Recuperación

- Revertir el commit de implementación; no hay cambios de esquema ni migraciones de datos que revertir.

## Historial de la ficha

- 2026-11-26: creación de la ficha e implementación local inicial; actualización con ajustes de estabilidad de calibración en imagen estática, video y recorrido web.
