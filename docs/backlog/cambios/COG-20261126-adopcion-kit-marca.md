# COG-20261126-adopcion-kit-marca · Adopción integral del kit de marca Aesteros (Manual v2.7)

- **Estado**: Implementado y validado localmente en rama `feat/branding-aesteros-kit` (PR/integración a `main` y despliegue pendientes)
- **Alcance**: Marca visual, tokens CSS, iconografía e ilustraciones oficiales, visualización científica por tipo de evidencia, movimiento y sistema opcional de sonido UI
- **Rama / Commit**: `feat/branding-aesteros-kit` (pendiente de integrar a `main` / PR)

## Problema

El repositorio ya contaba con los archivos fuente de marca en `brand-assets/` (`Aesteros-Manual-v2.html`, logotipos, ediciones, 55 iconos, 49 ilustraciones, escala de calor, fondos y 6 sonidos UI), pero la aplicación publicada conservaba assets parciales/legacy (`frsko_neuro*`, `motivo_*`, plantillas Next.js por defecto), nombres técnicos antiguos en módulos visibles, escalas categóricas/calor no alineadas con el manual, gráficas sin diferenciación visual por nivel de evidencia ni franja homogénea, y ausencia de animación de foco y sonido opcional.

## Comportamiento final

1. **Activos y tokens oficiales**:
   - Activos sincronizados en `public/brand/aesteros/` (logos SVG/animado/PNG/ediciones, `iconos.svg` + `iconos-tinta.svg` + `iconos.json`, sellos, 49 ilustraciones/portadas SVG, 12 fondos, `escala-calor.svg`, patrones, grano y 6 `.wav` UI).
   - Limpieza de archivos heredados (`brand-assets/f`, `public/{file,globe,next,vercel,window}.svg`, `public/brand/{frsko_neuro*,motivo_*}.svg`, `src/components/brand/{bubbles,wave}.tsx`).
   - `src/app/globals.css`, `src/app/layout.tsx` y `src/app/manifest.ts` actualizados manteniendo la paleta actual de `DESIGN.md` (`#f7f7f5` / `#0b0907` / `#ffb000`) e incorporando tokens `--aesteros-*`, `--aesteros-calor-1..8`, `--mov-*`, `--curva-*`, `--desenfoque-inicial` y `--chart-1..6`.
2. **Componentes de marca, nombres de módulos y copy**:
   - `Logo`, `Icon` (55 IDs oficiales + alias legacy + tinta monocroma), `BrandIllustration` (49 piezas) y `EvidenceBadge` (glyphs SVG nítidos por evidencia).
   - Nombres de módulos en `src/tools/registry.ts` alineados al Manual v2.7 (*Asociación implícita*, *Variantes implícitas*, *Seguimiento ocular*, *Análisis visual con IA*, *Auditoría SEO*, *Encuesta*, *Recorrido web*, *Seguimiento ocular web*).
   - Limpieza de copy visible (*liga mágica* → *liga para participantes*, *Recorrido* → *Primer vistazo* en visor IA, *Conclusiones con IA* → *Resumen redactado por IA*, widget embebido `#0b0907`/`#ffb000`, `USER_AGENT` `Aesteros-SEO-Audit/1.0`, reemplazo de clases `amber-*`/`emerald-*`/`red-600` por tokens semánticos).
3. **Gráficas y mapas de calor (§08–09)**:
   - `heatColor` en `src/tools/visual/engine/aoi.ts` con la escala oficial de 8 pasos (`#fff7e6` → `#8a2c00`, opacidad máx. ~85 %).
   - Leyenda `escala-calor`, paleta categórica Aesteros en `eye-results.tsx` y trazo `#14110c` / `#FFB000` en `attention-viewer.tsx`.
   - Nuevo `ChartFrame` con franja de lectura honesta, exportación SVG y patrones SVG (`Medido` sólido, `Estimado` trama diagonal, `Modelado` relleno tenue + contorno discontinuo). Van Westendorp con 4 patrones de línea; Gabor-Granger con barras + línea discontinua de ingreso; calculadora muestral con curva de efecto detectable e ilustración `mod-calculadora`; sellos `<EvidenceBadge>` en cabeceras faltantes.
4. **Movimiento y sonido UI (§13–14)**:
   - Cargador de dos puntos Aesteros en `src/app/(app)/loading.tsx` y pulso de halo (`aesteros-halo-pulse`) en calibración/validación.
   - `src/lib/brand-sound.ts` desactivado por defecto, activable desde `/settings`, bloqueado en rutas `/s/*` y `/b/*` y respetando `prefers-reduced-motion`.

## Archivos afectados

- `public/brand/aesteros/*`, `src/app/{globals.css,layout.tsx,manifest.ts,(app)/loading.tsx}`
- `src/components/brand/{logo,icon,illustration}.tsx`, `src/components/ui/{evidence-badge,empty-state}.tsx`
- `src/components/{entrar-screen,confirm-token-card,workspace-appearance,plan-credit-badge,sample-calculator,settings-panels,copy-link,study-tabs}.tsx`
- `src/components/membership/membership-hub.tsx`, `src/components/onboarding/{guided-tour-modal,onboarding-checklist}.tsx`
- `src/components/charts/{chart-frame,visual-charts,seo-charts,iat-charts,price-charts,variant-charts}.tsx`
- `src/tools/registry.ts`, `src/tools/seo/{crawl.ts,crawl.test.ts,ui/{overview,diagnostic-view,audit-view}.tsx}`
- `src/tools/visual/{engine/{aoi.ts,engine.test.ts},ui/{attention-viewer,asset-panels,attention-viewer.test}.tsx,video/{VideoNeuroRunner,VideoStudyRunner,VideoAttentionAffectViewer}.tsx}`
- `src/tools/eyetracking/ui/eye-results.tsx`, `src/tools/web-eyetracking/ui/overview.tsx`, `src/tools/web-visual/ui/overview.tsx`
- `src/tools/reports/ui/{ReportBars,VisualReportDashboard}.tsx`, `src/tools/battery/{ui/overview,runner/BatteryRunner}.tsx`
- `src/tools/{iat,variants,survey}/runner/*`, `src/lab/eyetracking/{EyeTrackingLab,ResultsView}.tsx`
- `src/app/api/embed/web-eyetrack.js/route.ts`, `src/app/(app)/{error,not-found,projects/page,projects/[id]/page,projects/[id]/studies/new/**,studies/[id]/analysis/page,studies/[id]/results/page}.tsx`
- `src/lib/{brand-sound.ts,brand-sound.test.ts,auth/password-reset.test.ts}`, `DESIGN.md`, `README.md`

## Dependencias, migraciones y configuración

- Sin nuevas dependencias npm ni variables de entorno ni migraciones de base de datos.
- Configura tokens CSS y manifiesto web (`manifest.ts`), reutilizando archivos estáticos locales bajo `/brand/aesteros/`.

## Pasos de réplica

1. Sincronizar los activos de `brand-assets/` hacia `public/brand/aesteros/` (sin sobrescribir el logotipo, nombre ni colores institucionales de ediciones universitarias).
2. Incorporar tokens `--aesteros-*`, `--chart-*` y utilidades de animación en `globals.css`, más `ChartFrame`, `brand-sound.ts` y componentes visuales adaptados respetando la identidad destino.
3. Verificar que rutas públicas `/s/*` y `/b/*` mantengan silencio y ausencia de adornos intrusivos, y validar `typecheck`, `lint`, pruebas y `build`.

## Compatibilidad universitaria (obligatorio por destino)

- **Identidad y diseño**: Las ediciones universitarias conservan su propio logotipo, dominio, paleta institucional y copy de marca. No se deben sobrescribir `Logo` institucional ni correos de contacto universitarios al portar componentes de gráficas o movimiento.
- **Autenticación, registro y roles (maestros y alumnos)**: Sin cambios en flujos de autenticación, autorización ni control de acceso por rol; el alta de alumnos sigue bloqueada fuera de los flujos propios de cada universidad.
- **Estado por destino**: Verificado únicamente en plataforma madre (Aesteros); todas las ediciones universitarias permanecen «sin verificar».

## Validación real y limitaciones

- `npm run typecheck`: OK (0 errores).
- `npx eslint` sobre los archivos nuevos/modificados (sin `settings-panels.tsx` preexistente): OK (0 errores introducidos; `npm run lint` global reporta 5 errores preexistentes de `react-hooks/set-state-in-effect` y 1 warning sin usar).
- `npm test`: **150/152 archivos y 1,362/1,365 pruebas aprobadas** (incluyendo `src/lib/brand-sound.test.ts` [3/3], `src/tools/visual/engine/engine.test.ts` [27/27], `src/app/(app)/projects/[id]/studies/new/page.test.tsx` [2/2], `src/components/membership/membership-hub.test.tsx` [2/2], `src/tools/visual/ui/attention-viewer.test.tsx` [13/13] y `src/tools/eyetracking/ui/eye-results.test.tsx` [4/4]). Persisten los 2 fallos preexistentes de la línea base (`src/tools/visual/video/VideoNeuroRunner.test.tsx` por `object.stream is not a function` y `src/tools/eyetracking/ui/new-study-form.test.tsx` línea 15).
- `npm run build`: OK (`next build`, 17 rutas estáticas generadas incluyendo `/manifest.webmanifest`).
- No incluye conversión a `.mp3`/`.ogg` de los sonidos `.wav` por falta de `ffmpeg` en el entorno (~500 KB totales en `.wav`, compatibles con navegadores modernos).
- Verificación visual interactiva en navegador vivo y despliegue a producción pendientes.
