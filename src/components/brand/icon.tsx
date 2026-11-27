import type { ReactNode } from "react";

/** Íconos oficiales del kit Aesteros (`public/brand/aesteros/iconos.svg` + `iconos-tinta.svg`). */
export const OFFICIAL_ICON_IDS = [
  "iat",
  "encuesta",
  "mirada",
  "vista",
  "seo",
  "bateria",
  "comparar",
  "vistazo",
  "mapa-calor",
  "calibracion",
  "camara",
  "estimulo",
  "video",
  "reaccion",
  "biblioteca",
  "participante",
  "maestro",
  "alumno",
  "equipo",
  "cliente",
  "muestra",
  "cuenta",
  "nuevo",
  "liga",
  "qr",
  "enviar",
  "calendario",
  "en-curso",
  "terminado",
  "exportar",
  "descargar",
  "compartir",
  "duplicar",
  "editar",
  "borrar",
  "filtrar",
  "buscar",
  "ajustes",
  "barras",
  "linea",
  "segmentos",
  "distribucion",
  "confianza",
  "informe",
  "tabla",
  "privacidad",
  "consentimiento",
  "alerta",
  "info",
  "ayuda",
  "notificacion",
  "inicio",
  "salir",
  "idioma",
  "tema",
] as const;

export type OfficialIconId = (typeof OFFICIAL_ICON_IDS)[number];

/** Glifos auxiliares para controles puntuales sin equivalente directo en el sprite oficial. */
const GLYPHS = {
  device: (
    <>
      <rect x="10" y="4" width="20" height="32" rx="4" />
      <Bubble cx={20} cy={30} r={2.6} />
    </>
  ),
  ban: (
    <>
      <circle cx="20" cy="20" r="14" />
      <path d="M10 10l20 20" />
      <Bubble cx={34} cy={7} r={3.5} />
    </>
  ),
  inbox: (
    <>
      <path d="M5 22l5-14h20l5 14v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z" />
      <path d="M5 22h9l2 4h8l2-4h9" />
      <Bubble cx={20} cy={14} r={3.2} />
    </>
  ),
  refresh: (
    <>
      <path d="M33 15A14 14 0 0 0 8 14M7 5v9h9M7 25a14 14 0 0 0 25 1M33 35v-9h-9" />
      <Bubble cx={20} cy={20} r={3} />
    </>
  ),
  arrow: (
    <>
      <path d="M7 20h24M23 12l8 8-8 8" />
      <Bubble cx={33} cy={8} r={3.2} />
    </>
  ),
  flag: (
    <>
      <path d="M9 36V6M9 8h20l-4 7 4 7H9" />
      <Bubble cx={17} cy={15} r={3} />
    </>
  ),
  radio: (
    <>
      <circle cx="20" cy="20" r="14" />
      <Bubble cx={20} cy={20} r={5.5} />
    </>
  ),
  checks: (
    <>
      <rect x="6" y="6" width="28" height="28" rx="6" />
      <path d="M13 20.5l5 5 9-10" />
      <Bubble cx={33} cy={7} r={3.5} />
    </>
  ),
  hash: (
    <>
      <path d="M15 6l-3 24M28 6l-3 24M6 14h26M5 24h26" />
      <Bubble cx={33} cy={34} r={3.2} />
    </>
  ),
  coin: (
    <>
      <circle cx="20" cy="20" r="15" />
      <path d="M24.5 14.5h-6a3.5 3.5 0 0 0 0 7h3a3.5 3.5 0 0 1 0 7h-6.5M20 10v4.5M20 28.5V32" />
      <Bubble cx={34} cy={7} r={3.4} />
    </>
  ),
  chevron: (
    <>
      <path d="M9 15l11 11 11-11" />
      <Bubble cx={33} cy={8} r={3.2} />
    </>
  ),
  close: (
    <>
      <path d="M11 11l18 18M29 11L11 29" />
      <Bubble cx={33} cy={33} r={3.2} />
    </>
  ),
} satisfies Record<string, ReactNode>;

const OFFICIAL_SET = new Set<string>(OFFICIAL_ICON_IDS);

/** Alias heredados y nombres semánticos mapeados a los 55 íconos oficiales del kit. */
const LEGACY_TO_OFFICIAL = {
  neuro: "iat",
  results: "barras",
  search: "buscar",
  target: "muestra",
  agenda: "calendario",
  chat: "ayuda",
  bolt: "reaccion",
  folder: "biblioteca",
  eye: "mirada",
  survey: "encuesta",
  link: "liga",
  table: "tabla",
  settings: "ajustes",
  plus: "nuevo",
  download: "descargar",
  copy: "duplicar",
  check: "terminado",
  trash: "borrar",
  image: "estimulo",
  clock: "en-curso",
  layers: "bateria",
  user: "cuenta",
  alert: "alerta",
  lock: "privacidad",
  scale: "confianza",
  gauge: "vistazo",
  lines: "linea",
} as const satisfies Record<string, OfficialIconId>;

export type IconName =
  | OfficialIconId
  | keyof typeof LEGACY_TO_OFFICIAL
  | keyof typeof GLYPHS;

function Bubble({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return <circle cx={cx} cy={cy} r={r} fill="var(--primary)" stroke="none" />;
}

/** Icono de marca. Decorativo por defecto (`aria-hidden`); pasa `title` si es la única etiqueta del control. */
export function Icon({
  name,
  className = "size-6",
  title,
  ink = "color",
}: {
  name: IconName;
  className?: string;
  title?: string;
  ink?: "color" | "tinta";
}) {
  const official = OFFICIAL_SET.has(name)
    ? (name as OfficialIconId)
    : LEGACY_TO_OFFICIAL[name as keyof typeof LEGACY_TO_OFFICIAL];
  const sprite =
    ink === "tinta"
      ? "/brand/aesteros/iconos-tinta.svg"
      : "/brand/aesteros/iconos.svg";

  return (
    <svg
      viewBox={official ? "0 0 24 24" : "0 0 40 40"}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {official ? (
        <use href={`${sprite}#${official}`} />
      ) : (
        GLYPHS[name as keyof typeof GLYPHS]
      )}
    </svg>
  );
}

export const ICON_NAMES = [
  ...OFFICIAL_ICON_IDS,
  ...(Object.keys(LEGACY_TO_OFFICIAL) as (keyof typeof LEGACY_TO_OFFICIAL)[]),
  ...(Object.keys(GLYPHS) as (keyof typeof GLYPHS)[]),
] as IconName[];
