import { BrandImage } from "./brand-image";

export const ILLUSTRATION_NAMES = [
  // Herramientas (11)
  "asociacion",
  "encuesta",
  "ocular",
  "atencion",
  "seo",
  "informe",
  "video-facial",
  "recorrido-web",
  "variantes",
  "precio",
  "calibracion",
  // Conceptos (5)
  "comparar",
  "muestra",
  "margen",
  "nitido",
  "vistazo",
  // Estados de la plataforma (9)
  "vacio",
  "sinres",
  "error",
  "sinconexion",
  "encampo",
  "listo",
  "participante",
  "equipo",
  "privacidad",
  // Módulos (9)
  "mod-estudios",
  "mod-baterias",
  "mod-estimulos",
  "mod-participantes",
  "mod-comparacion",
  "mod-compartir",
  "mod-proyectos",
  "mod-calculadora",
  "mod-alumnos",
  // Primeros pasos (4)
  "paso-pregunta",
  "paso-prueba",
  "paso-invita",
  "paso-informe",
  // Pagos y planes (4)
  "plan-gratuito",
  "plan-pago",
  "plan-limite",
  "plan-rechazado",
  // Lado del participante (4)
  "part-bienvenida",
  "part-calibracion",
  "part-pausa",
  "part-gracias",
  // Portadas (3)
  "portada-capitulo",
  "portada-evento",
  "portada-informe",
] as const;

export type IllustrationName = (typeof ILLUSTRATION_NAMES)[number];

export function BrandIllustration({
  name,
  className = "",
  tone = "auto",
}: {
  name: IllustrationName;
  className?: string;
  tone?: "auto" | "deep";
}) {
  const isCover = name.startsWith("portada-");
  const image = (theme: "claro" | "oscuro") =>
    isCover
      ? `/brand/aesteros/${name}-${theme}.svg`
      : `/brand/aesteros/ilustracion-${name}-${theme}.svg`;

  return (
    <BrandImage
      light={image("claro")}
      dark={image("oscuro")}
      tone={tone}
      alt=""
      width={isCover ? 480 : 240}
      height={isCover ? 270 : 180}
      className={className}
    />
  );
}
