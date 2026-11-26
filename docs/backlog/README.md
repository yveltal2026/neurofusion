# Backlog de Aesteros

Registro versionado de cambios y de su adopción entre ediciones universitarias. Incluye trabajo pendiente y entregado; complementa los roadmaps técnicos existentes. El nombre visible de la plataforma principal es Aesteros. Las referencias históricas conservan «CognIA» y los identificadores técnicos heredados.

## Índice

| ID | Cambio | Estado del trabajo en origen | Alcance |
| --- | --- | --- | --- |
| [COG-20261126-reenvio-confirmacion-registro](cambios/COG-20261126-reenvio-confirmacion-registro.md) | Detección de correo ya registrado (`identities: []`), reenvío de confirmación, ruta `/auth/confirm` anti-escáner y manejo de `#error_code=otp_expired` | Integrado en `main` | Plataforma principal (requiere adaptación en universidades) |
| [COG-20261126-mejoras-demo-ux](cambios/COG-20261126-mejoras-demo-ux.md) | Costos de créditos en botones IA, tope de 10 participantes en DEMO, retiro de Journey en Análisis visual, Membresía en Ajustes y `Ctrl + K` | Integrado en `main`; migración confirmada por propietario en Supabase; producción pendiente de verificar | Plataforma principal (UI compartible) |
| [COG-20261120-actualizacion-modelos-gemini4](cambios/COG-20261120-actualizacion-modelos-gemini4.md) | Actualización de cascada IA a Gemini 4 (`gemini-4-hydrogen`, `gemini-4-neon`, `gemini-4-carbon`) y `xhigh` | Integrado en `main` mediante [PR #30](https://github.com/yveltal2026/neurofusion/pull/30) (`5f577f5`); pruebas con API real y despliegue pendientes | Compartido |
| [COG-20261120-demo-onboarding-membresia](cambios/COG-20261120-demo-onboarding-membresia.md) | Registro público DEMO con audiencia, límites/créditos, membresía por perfil y onboarding gamificado | Integrado en `main` mediante [PR #29](https://github.com/yveltal2026/neurofusion/pull/29); migración confirmada por propietario en Supabase; producción pendiente de verificar | Plataforma principal (requiere adaptación en universidades) |
| [COG-20261120-critique-eyetracking-visual](cambios/COG-20261120-critique-eyetracking-visual.md) | Mejoras UX/UI en Eye tracking con webcam y Análisis visual con IA | Integrado en `main` desde `feat/redisenio-visual` (`f43177c`); despliegue pendiente | Compartido |
| [COG-20261119-eyetracking-web](cambios/COG-20261119-eyetracking-web.md) | Eyetracking para Web (`web_eyetracking`) con snippet `<head>` y modo sin código | Integrado en `main`; despliegue pendiente | Compartido |
| [COG-20261119-imagen-web-separada](cambios/COG-20261119-imagen-web-separada.md) | Separar Análisis de Imagen Web (`web_visual`) en Diagnóstico digital | Integrado en `main`; despliegue pendiente | Compartido |
| [COG-20261119-redisenio-aesteros](cambios/COG-20261119-redisenio-aesteros.md) | Marca Aesteros, temas y navegación lateral contextual | Primera entrega integrada mediante [PR #27](https://github.com/yveltal2026/neurofusion/pull/27); navegación lateral y ajustes visuales integrados en `main` desde `feat/redisenio-visual`; despliegue pendiente | Plataforma principal |
| [COG-20261111-analisis-imagenes-ia](cambios/COG-20261111-analisis-imagenes-ia.md) | Formatos impresos, análisis dividido, zoom/paneo y resultados reorganizados | Réplica Anáhuac → CognIA implementada localmente; integración y despliegue pendientes | Compartido |
| [COG-20261112-video-facial-eyetracking](cambios/COG-20261112-video-facial-eyetracking.md) | Video con mirada, señales faciales, R2 y CSV | Réplica adaptada localmente; credenciales/CORS, producción y cámara física pendientes | Compartido |
| [COG-20261031-informes-herramientas](cambios/COG-20261031-informes-herramientas.md) | Informes de encuesta, eye tracking y análisis visual con reporte breve de IA | Integrado en `main` mediante [PR #25](https://github.com/yveltal2026/neurofusion/pull/25), merge `054bd54`; producción pendiente de verificar | Compartido |
| [COG-20261030-imagenes-cuestionario](cambios/COG-20261030-imagenes-cuestionario.md) | Imagen opcional en cualquier formato de pregunta propia del cuestionario | Integrado en `main` mediante [PR #24](https://github.com/yveltal2026/neurofusion/pull/24), merge `f48f948`; producción pendiente de verificar | Compartido |
| [COG-20261028-eyetracking-movil](cambios/COG-20261028-eyetracking-movil.md) | Cámara móvil, vista junto a calibración y medición de pantalla con tarjeta | Primera entrega integrada: [PR #10](https://github.com/yveltal2026/neurofusion/pull/10); detección Android confirmada tras [PR #12](https://github.com/yveltal2026/neurofusion/pull/12); recortes integrados en [PR #13](https://github.com/yveltal2026/neurofusion/pull/13); preparación guiada integrada en [PR #14](https://github.com/yveltal2026/neurofusion/pull/14); GPU móvil y diagnóstico integrados (`902c10a`), [PR #15](https://github.com/yveltal2026/neurofusion/pull/15); recuperación sin rostro y diagnóstico siempre accesible integrados (`22f5154`) en [PR #16](https://github.com/yveltal2026/neurofusion/pull/16); diagnóstico físico confirma CPU a 10 FPS; optimización integrada (`7679b62`) en [PR #17](https://github.com/yveltal2026/neurofusion/pull/17), JSON nuevo: 17.86 FPS de media, caídas a 10/s antes de calibrar; selección de inferencia integrada (`1bb8a46`) en [PR #18](https://github.com/yveltal2026/neurofusion/pull/18), JSON posterior: 9.79 FPS; CPU paralela integrada (`e15fa4c`) en [PR #19](https://github.com/yveltal2026/neurofusion/pull/19), JSON físico confirma paralelo activo, 17.20 análisis/s y aprox. 13.9 lecturas válidas/s; lectura GPU asíncrona y diagnóstico de descartes integrados (`8e539ed`), [PR #20](https://github.com/yveltal2026/neurofusion/pull/20); propietario confirma calibración y dos imágenes; recuperación bloqueada por cambios de geometría reproducida y corregida en [PR #21](https://github.com/yveltal2026/neurofusion/pull/21), integrado (`db4fc80`); rechazo repetido de ajuste fino: revisión previa y validación independiente de base integradas en [PR #22](https://github.com/yveltal2026/neurofusion/pull/22) (`96acaa9`); propietario confirma funcionamiento correcto; [paquete Anáhuac 2026-10-30.1](../replicas/eyetracking-anahuac/GUIA.md) preparado y verificado, generador integrado en [PR #23](https://github.com/yveltal2026/neurofusion/pull/23) (`05af188`); aplicación universitaria pendiente | Compartido |
| [COG-20261028-registro-cambios](cambios/COG-20261028-registro-cambios.md) | Backlog y protocolo para replicar cambios | Integrado en `main` | Compartido |
| [COG-20261028-actividad-analisis-visual](cambios/COG-20261028-actividad-analisis-visual.md) | Señales de actividad durante análisis de imágenes | Integrado en `main` | Compartido |
| [COG-20261028-diagnostico-cascada-gemini](cambios/COG-20261028-diagnostico-cascada-gemini.md) | Confirmar por qué responde Flash Lite | En diagnóstico; requiere acceso al despliegue | Compartido; configuración por edición |
| [COG-20261028-compatibilidad-universitaria](cambios/COG-20261028-compatibilidad-universitaria.md) | Preservar roles y registro exclusivo de maestros al replicar | Integrado en `main` | Proceso compartido; política de ediciones universitarias |

La [matriz de adopción](ADOPCION.md) indica qué se ha verificado en cada edición. Una ficha implementada no implica que esté integrada o desplegada.

## Registrar un cambio

1. Busca si ya existe una ficha del mismo alcance.
2. Copia [PLANTILLA.md](PLANTILLA.md) a `cambios/COG-AAAAMMDD-descripcion-breve.md`, usando la fecha local del responsable. Si hay colisión con otro trabajo, añade un sufijo identificable. Conserva el ID al replicarlo.
3. Completa la ficha y añade una fila al índice y a la matriz. Para un cambio exclusivo indica la universidad y el motivo.
4. Incluye la documentación en la misma entrega que la implementación. Una ficha puede agrupar varios commits del mismo cambio; enumera todos en orden.
5. Al integrar, registra el commit o PR y actualiza el estado con evidencia. Los commits que implementan el cambio se pueden referenciar desde una actualización posterior de la ficha, sin intentar registrar el hash del propio commit que todavía no existe.

Estados del trabajo: **propuesto → en diagnóstico / en curso → implementado localmente → integrado**. También se puede marcar **descartado** con motivo. El despliegue y la adopción se registran por destino en la matriz, de forma independiente.

## Replicar en otro repositorio

Es obligatorio revisar el [contrato de compatibilidad universitaria](COMPATIBILIDAD_UNIVERSITARIA.md): las ediciones universitarias distinguen alumnos y maestros y sólo permiten autorregistro de maestros con correo institucional. Cada ficha debe documentar su impacto y la evidencia por destino antes de dar una réplica por validada. La plataforma madre no es la fuente de sus reglas de acceso.

1. Confirma la versión del destino, dependencias y personalizaciones; revisa la ficha y el diff completo antes de aplicar. No transfieras secretos, datos, dominios ni identidad institucional.
2. Si ambos repositorios comparten historial, trae los commits desde el repositorio de origen y aplica los commits de implementación en el orden de la ficha mediante `git cherry-pick -x <SHA>`. Trabaja en una rama de réplica. Si el commit es un merge, revisa sus padres y prefiere los commits de implementación; no elijas un padre automáticamente.
3. Si no comparten historial o la arquitectura diverge, implementa el comportamiento descrito como adaptación. Registra los archivos equivalentes y las diferencias; no lo marques como copia exacta.
4. Aplica migraciones/configuración descritas y ejecuta los criterios de aceptación en el destino. Una prueba de origen no certifica otra edición.
5. Conserva el ID y la ficha en el destino. Registra su commit/PR y el método utilizado (`cherry-pick` o adaptación). Actualiza la matriz central cuando haya evidencia verificable.
6. Marca «desplegado» sólo después de confirmar el despliegue y su comprobación funcional. Un merge por sí solo no prueba producción.

Al incorporar una edición, copia también las instrucciones de registro de `AGENTS.md`. Este registro no conecta repositorios ni crea automatizaciones: cada entrega debe actualizarlo. Los cambios hechos fuera de este flujo necesitan incorporarse con su evidencia.

## Alcance inicial

El registro empieza con esta sesión; no es un inventario retrospectivo completo. El código de partida inspeccionado es `f53ec571a2884aab5901872521cb36a82057331e` de `main` en `yveltal2026/neurofusion`. Las fichas iniciales distinguen los cambios de esta entrega de ese punto de partida. El propietario ha establecido `main` como fuente central del backlog para las réplicas universitarias; consultar siempre su versión actualizada. No se ha inspeccionado el repositorio de Anáhuac Mayab ni otras ediciones.
