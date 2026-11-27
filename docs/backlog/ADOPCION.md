# Adopción por edición de Aesteros

## Destinos

| Edición | Repositorio | Rama de integración | Entorno/despliegue |
| --- | --- | --- | --- |
| CognIA, origen de este registro | [yveltal2026/neurofusion](https://github.com/yveltal2026/neurofusion) | `main` | Pendiente de identificar; sin acceso confirmado al proyecto de Vercel |
| Anáhuac Mayab | Pendiente de vincular | Sin verificar | Sin verificar |
| Otras universidades | Añadir una fila por edición cuando exista | Sin verificar | Sin verificar |

## Matriz

La integración de una mejora no certifica su compatibilidad de acceso universitario. Consultar el [contrato universitario](COMPATIBILIDAD_UNIVERSITARIA.md) y registrar la evidencia por destino.

| ID | Edición | Implementación / integración | Validación en destino | Despliegue |
| --- | --- | --- | --- | --- |
| COG-20261126-calibracion-y-tabs-web | CognIA, origen | Integrado en `main` (sobre `d3847b2`) | `typecheck` (0 errores), `eslint` en archivos modificados (0 errores) y 9 suites Vitest focales aprobadas (67 pruebas de calibración/eyetracking/video/web + tabs/proxy/token); cámara física, Supabase real y sitio externo pendientes | Pendiente |
| COG-20261126-calibracion-y-tabs-web | Anáhuac Mayab | Sin aplicar | Sin verificar; sin impacto esperado en autenticación ni roles | Sin verificar |
| COG-20261126-adopcion-kit-marca | Aesteros, plataforma principal (origen) | Integrado en `main` desde `feat/branding-aesteros-kit` (implementación `acace9b`) | `npm run typecheck` (0 errores), `npx eslint` en archivos nuevos/modificados (0 errores nuevos), `npm test` (150/152 archivos y 1,362/1,365 pruebas OK; 2 fallos preexistentes en `VideoNeuroRunner.test.tsx` y `new-study-form.test.tsx`), `npm run build` OK | Despliegue de `main` pendiente de verificar |
| COG-20261126-adopcion-kit-marca | Anáhuac Mayab | Sin aplicar; requiere adaptar activos/gráficas conservando identidad, dominios y acceso universitarios | Sin verificar | Sin verificar |
| COG-20261126-reenvio-confirmacion-registro | CognIA, origen | Integrado en `main` (sobre `6cef71c`) | Vitest (`actions.test.ts`, `entrar-screen.test.tsx`, `rls-audit.test.ts`), `tsc --noEmit` y `eslint` con Supabase simulado; envío SMTP real pendiente | Pendiente |
| COG-20261126-reenvio-confirmacion-registro | Anáhuac Mayab | Sin aplicar; requiere adaptación para preservar validación de dominios y bloqueo de autorregistro de alumnos | Sin verificar | Sin verificar |
| COG-20261126-mejoras-demo-ux | CognIA, origen | Integrado en `main` (posterior a `4ac9775`); migración aplicada en Supabase por propietario | `typecheck` (0 errores), `eslint` en archivos modificados (0 errores) y 37 pruebas Vitest en 11 suites correctos; producción pendiente de verificar | Despliegue de `main` pendiente de verificar |
| COG-20261126-mejoras-demo-ux | Anáhuac Mayab | Sin aplicar | Sin verificar; sin impacto esperado en autenticación ni roles | Sin verificar |
| COG-20261120-actualizacion-modelos-gemini4 | CognIA, origen | Integrado en `main` mediante [PR #30](https://github.com/yveltal2026/neurofusion/pull/30) (`5f577f5`) | `typecheck`, `eslint src/lib/ai/` y pruebas `cascade.test.ts` / `ai.test.ts` correctas; llamadas en vivo a Google pendientes de probar con keys reales | Despliegue de `main` pendiente de verificar |
| COG-20261120-actualizacion-modelos-gemini4 | Anáhuac Mayab | Sin aplicar | Sin verificar; sin impacto esperado en autenticación, roles ni acceso | Sin verificar |
| COG-20261120-demo-onboarding-membresia | CognIA, origen | Integrado en `main` mediante [PR #29](https://github.com/yveltal2026/neurofusion/pull/29) (`f39cbe5` + merge con `origin/main`) | `typecheck` y 9 suites Vitest tras merge con `origin/main` correctas; propietario confirma migración en Supabase; verificación en producción pendiente | Preview [Vercel](https://vercel.com/neurofusion1/neurofusion/DamLxuXWEXnavdc7nGg9DXG5j289) correcto; despliegue de `main` pendiente de verificar |
| COG-20261120-demo-onboarding-membresia | Anáhuac Mayab | Sin aplicar; requiere adaptación para preservar bloqueo de autorregistro de alumnos | Sin verificar; no copiar flujo de registro público abierto | Sin verificar |
| COG-20261120-critique-eyetracking-visual | Aesteros, plataforma principal | Integrado en `main` desde `feat/redisenio-visual` (`f43177c`) | 50 pruebas focales en 6 archivos (Vitest), `next typegen && tsc --noEmit` y `impeccable detect --changed` correctos en origen; navegador en vivo pendiente | Sin verificar |
| COG-20261120-critique-eyetracking-visual | Anáhuac Mayab | Sin aplicar | Sin verificar; sin impacto esperado en autenticación ni roles | Sin verificar |
| COG-20261119-eyetracking-web | CognIA, origen | Integrado en `main` (`web_eyetracking`, migración, API CORS, snippet y runner) | `typecheck`, `lint` y Vitest locales; Supabase real y sitio externo pendientes | Pendiente |
| COG-20261119-eyetracking-web | Anáhuac Mayab | Sin aplicar | Sin verificar; conservar acreditación de maestros y reglas de acceso del destino | Sin verificar |
| COG-20261119-imagen-web-separada | CognIA, origen | Integrado en `main` (`web_visual`, migración y UI) | `typecheck`, `lint` y Vitest locales; Supabase real pendiente | Pendiente |
| COG-20261119-imagen-web-separada | Anáhuac Mayab | Sin aplicar | Sin verificar; conservar acreditación de maestros y reglas de acceso del destino | Sin verificar |
| COG-20261119-redisenio-aesteros | Aesteros, plataforma principal | [PR #27](https://github.com/yveltal2026/neurofusion/pull/27) integrado en `main` (`a28ec45`); navegación lateral y pulido visual integrados en `main` desde `feat/redisenio-visual` | Navegación, apariencia, alta e impresión probadas en Chromium con Supabase simulado. Cámara física pendiente | Despliegue pendiente de verificar |
| COG-20261031-informes-herramientas | CognIA, origen | Implementación `5a7d468`; [PR #25](https://github.com/yveltal2026/neurofusion/pull/25) integrado en `main`, merge `054bd54` | 456 pruebas en 51 archivos correctas; tipos, ESLint y build con fuentes simuladas correctos. Chromium local 1360×900 y 390×844 en las tres vistas: navegación, gráficos, abiertas, CSV/PDF y reporte guardado/obsoleto, sin errores ni desbordamiento de página. Proveedor y base de datos simulados; producción pendiente | Check Vercel del head `762fd61` correcto: [preview](https://vercel.com/neurofusion1/neurofusion/GWXzcCs8s4QKbLdh1GMCxejYXTtp). Producción pendiente de verificar |
| COG-20261031-informes-herramientas | Anáhuac Mayab | Sin aplicar | Sin verificar; conservar acreditación de maestros, acceso de alumnos y permisos institucionales | Sin verificar |
| COG-20261030-imagenes-cuestionario | CognIA, origen | Implementación `73d2bfd`, documentación `ab27024`; [PR #24](https://github.com/yveltal2026/neurofusion/pull/24) integrado en `main`, merge `f48f948` | 409 pruebas correctas con Storage simulado y sharp real; TypeScript, ESLint y build con fuentes simuladas correctos. Chromium local 1360×900 y 390×844: carga, seis formatos, imágenes del participante y envío en preview. Supabase real pendiente: sin claves y consulta de sólo lectura rechazada por el conector | Check Vercel del head `ab27024` correcto: [preview](https://vercel.com/neurofusion1/neurofusion/EY6SFjp9FkLPnT1xdybSNQVsWTiX). Producción pendiente de verificar |
| COG-20261030-imagenes-cuestionario | Anáhuac Mayab | Sin aplicar | Sin verificar; conservar autenticación, roles, registro institucional y controles de Storage del destino | Sin verificar |
| COG-20261111-analisis-imagenes-ia | CognIA, destino | Implementación local desde main `6ecd180`, fuente aportada Anáhuac `c218ba1` | 342 pruebas ampliadas, tipos, lint y build correctos; 2 comprobaciones de preparación en navegador correctas | Sin verificar |
| COG-20261112-video-facial-eyetracking | CognIA, destino | Implementación local adaptada; 18 puntos y protecciones de lecturas/almacenamiento | Flujo de 18 puntos, video y guardado con cámara/API simuladas; 27 pruebas focales finales y prueba CSV correctas. Credenciales/cámara real pendientes | R2/CORS y cámara real pendientes |
| COG-20261111-analisis-imagenes-ia | Anáhuac Mayab, origen | Paquete recibido hasta `c218ba1`; repo declarado `alexis-anahuac/neurofusion-anahuac` | Sin verificar directamente en esta sesión | Sin verificar |
| COG-20261112-video-facial-eyetracking | Anáhuac Mayab, origen | Paquete recibido y ficha original conservada; no modificado el repositorio universitario | Sin verificar directamente en esta sesión | Sin verificar |
| COG-20261028-eyetracking-movil | CognIA, origen | Seguimientos PR #10–#22 integrados en `main`; implementación `0f020a4`, [PR #22](https://github.com/yveltal2026/neurofusion/pull/22), merge `96acaa9`. Historial en la ficha | Propietario reporta dos rechazos de ajuste fino. Revisión selectiva previa y conservación de base sólo para validación independiente; 168 pruebas, TypeScript, ESLint y build webpack correctos. Se prueba inicio bloqueado con precisión insuficiente y finalización tras validar. Pruebas con cámara/API simuladas; propietario confirma ahora funcionamiento correcto del origen tras #22. Paquete 2026-10-30.1 verificado por integridad/aplicación sobre base; generador/guía integrados mediante PR #23 (`05af188`). Universidades sin verificar | Preview PR #22 correcto en `0f020a4`; estado Vercel de main `96acaa9` correcto, [referencia](https://vercel.com/neurofusion1/neurofusion/7pqyMaRxkW6P4ye9ycCdLK44VVoM). Runtime remoto sin inspeccionar; cámara física pendiente |
| COG-20261028-eyetracking-movil | Anáhuac Mayab | Paquete 2026-10-30.1 preparado; [guía](../replicas/eyetracking-anahuac/GUIA.md). Sin aplicar: repositorio aún no vinculado | Sin verificar; requiere adaptación y pruebas en destino | Sin verificar |
| COG-20261028-registro-cambios | CognIA, origen | Integrado en `main`: `4097c6b` | Revisión documental y enlaces locales | No verificado |
| COG-20261028-actividad-analisis-visual | CognIA, origen | Integrado en `main`: `e4bd3fc` | 67 pruebas relevantes, TypeScript y ESLint correctos; sin comprobación en producción | No verificado |
| COG-20261028-diagnostico-cascada-gemini | CognIA, origen | Diagnóstico; sin cambio de modelos | Orden del código inspeccionado; configuración y registros de producción pendientes | No aplica todavía |
| COG-20261028-registro-cambios | Anáhuac Mayab | Sin verificar | Sin verificar | Sin verificar |
| COG-20261028-actividad-analisis-visual | Anáhuac Mayab | Sin verificar | Sin verificar | Sin verificar |
| COG-20261028-diagnostico-cascada-gemini | Anáhuac Mayab | Sin verificar | Sin verificar | Sin verificar |
| COG-20261028-compatibilidad-universitaria | CognIA, origen | Integrado en `main`: `5c4d4fd` | Contrato documental revisado; no cambia acceso de la plataforma madre | No aplica al comportamiento de la app |
| COG-20261028-compatibilidad-universitaria | Anáhuac Mayab | Sin verificar | Requisito declarado; implementación sin inspeccionar | Sin verificar |

Al verificar una integración, sustituye «local» o «sin verificar» por el commit/PR del destino y la fecha. Para un despliegue, añade su referencia y la comprobación realizada. Usa «no aplica» sólo con un motivo documentado. Ningún registro de origen certifica automáticamente Anáhuac Mayab u otra universidad.

## Perfiles de acceso protegidos

| Edición | Roles y autorregistro exigidos | Dominios autorizados | Acreditación de maestro | Acceso de alumnos | Última verificación técnica |
| --- | --- | --- | --- | --- | --- |
| CognIA, plataforma madre | Política universitaria no impuesta; conservar su política propia | No inspeccionados para esta ficha | No aplica al contrato universitario | No aplica al contrato universitario | No realizada |
| Anáhuac Mayab | Maestro/alumno; sólo maestros con correo institucional pueden autorregistrarse; alumnos no | Pendientes de identificar | Mecanismo pendiente de inspeccionar; dominio por sí solo insuficiente | Conservar el existente; pendiente de identificar | Sin verificar; requisito declarado por el propietario el 2026-10-28 |
| Futuras universidades | Maestro/alumno; sólo maestros con correo institucional pueden autorregistrarse; alumnos no | Definir por edición | Identificar por edición | Conservar el de cada edición | Sin verificar; crear perfil individual al incorporar cada universidad |

## Compatibilidad de réplicas pendientes

| ID | Destino | Evaluación de compatibilidad | Evidencia / siguiente paso |
| --- | --- | --- | --- |
| COG-20261028-eyetracking-movil | Anáhuac Mayab | Sin verificar | Paquete consolidado disponible; identificar repositorio, adaptar corredor y servidor, conservar política institucional y probar cámara real/controles de acceso vigentes |
| COG-20261028-registro-cambios | Anáhuac Mayab | Sin verificar | Incorporar instrucciones y revisar perfil universitario |
| COG-20261028-actividad-analisis-visual | Anáhuac Mayab | Sin verificar | El parche de origen es de interfaz visual; revisar diff adaptado y verificación de acceso vigente del destino |
| COG-20261028-diagnostico-cascada-gemini | Anáhuac Mayab | Sin verificar | Diagnosticar configuración de IA propia sin sustituir configuración de acceso |
| COG-20261028-compatibilidad-universitaria | Anáhuac Mayab | Sin verificar | Incorporar contrato y acreditar cumplimiento de los casos de aceptación |

Para nuevas réplicas añadir una fila por ID/destino y clasificar como «compatible y verificado», «requiere adaptación», «sin verificar» o «no aplica» con motivo. No marcar como validada o lista para desplegar una réplica con compatibilidad pendiente.
