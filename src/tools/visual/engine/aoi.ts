/**
 * Áreas de interés (AOI) y renders de atención. Puerto del módulo attention de NeuroSEO
 * con dos cambios: (1) las AOI pueden venir de la IA, pero el analista las revisa;
 * (2) el render es determinista (sin jitter aleatorio) y con umbral para no teñir toda
 * la imagen (defecto D-14). Coordenadas normalizadas 0–1 respecto a la imagen completa.
 */
import { z } from "zod";

export const AOI_KINDS = ["headline", "cta", "logo", "product", "person", "price", "offer", "text", "image", "navigation", "form", "badge", "other"] as const;
export type AoiKind = (typeof AOI_KINDS)[number];

export const AOI_KIND_LABEL: Record<AoiKind, string> = {
  headline: "Titular",
  cta: "Llamado a la acción",
  logo: "Logotipo",
  product: "Producto",
  person: "Persona / rostro",
  price: "Precio",
  offer: "Oferta / promoción",
  text: "Texto",
  image: "Imagen",
  navigation: "Navegación",
  form: "Formulario",
  badge: "Sello / insignia",
  other: "Otro",
};

const unit = z.number().min(0).max(1);

export const aoiSchema = z
  .object({
    id: z.string().trim().min(1).max(12),
    label: z.string().trim().min(1).max(80),
    kind: z.enum(AOI_KINDS),
    box: z.tuple([unit, unit, unit, unit]),
    /** Atracción visual estimada (0–1): peso en el mapa de calor. */
    attention: unit,
    /** Importancia para el objetivo de la pieza (1–5). */
    importance: z.number().int().min(1).max(5),
    /** Posición en el recorrido visual estimado (1 = primero); null si no se prevé que se mire. */
    order: z.number().int().min(1).max(50).nullable(),
  })
  .refine((a) => a.box[2] > a.box[0] && a.box[3] > a.box[1], "La caja debe tener ancho y alto");

export type Aoi = z.infer<typeof aoiSchema>;
export const aoiListSchema = z.array(aoiSchema).max(30);

/** Atracción máxima para considerar que un elemento pasa desapercibido. */
export const LOW_ATTENTION = 0.4;

/** Zonas ciegas: elementos importantes (≥ 4) con atracción baja (≤ 0.4). */
export function blindZones(aois: Aoi[]): Aoi[] {
  return aois.filter((a) => a.importance >= 4 && a.attention <= LOW_ATTENTION);
}

export type ColdLevel = "blind" | "low";
export interface ColdZone {
  aoi: Aoi;
  /** «blind» = importante (4–5) y poco visto; «low» = importancia media (3) y poco visto. */
  level: ColdLevel;
}

/**
 * Elementos "fríos": atracción baja (≤ 0.4) y que importan (≥ 3). Los de importancia 4–5 son zonas
 * ciegas; los de importancia 3 se muestran aparte como «baja atención». Primero los más importantes.
 */
export function coldZones(aois: Aoi[]): ColdZone[] {
  return aois
    .filter((a) => a.importance >= 3 && a.attention <= LOW_ATTENTION)
    .map((aoi): ColdZone => ({ aoi, level: aoi.importance >= 4 ? "blind" : "low" }))
    .sort((a, b) => b.aoi.importance - a.aoi.importance || a.aoi.attention - b.aoi.attention);
}

/** Elementos que importan (≥ 3) pero a los que la IA no prevé que se mire (sin lugar en el recorrido). */
export function outsidePath(aois: Aoi[]): Aoi[] {
  return aois.filter((a) => a.order === null && a.importance >= 3).sort((a, b) => b.importance - a.importance);
}

/** Recorrido visual estimado: AOI con orden, de menor a mayor. */
export function gazePath(aois: Aoi[]): Aoi[] {
  return aois.filter((a) => a.order !== null).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

/** Dónde cae la cabeza dentro de la caja de una persona (fracción de su alto, desde arriba). */
export const HEAD_FRACTION = 0.2;

/** Punto donde se concentra la mirada en un elemento: la cabeza si es una persona; si no, el centro de la caja. */
export function focalPoint(a: Aoi): [number, number] {
  const [x0, y0, x1, y1] = a.box;
  return [(x0 + x1) / 2, a.kind === "person" ? y0 + (y1 - y0) * HEAD_FRACTION : (y0 + y1) / 2];
}

/** Cuánto se difumina el calor fuera de la caja de su elemento (fracción del ancho de la imagen). */
const EDGE_SOFTNESS = 0.02;

/**
 * Campo de atención sobre una rejilla gw×gh (valores 0–1). Una campana gaussiana por AOI con amplitud
 * = attention, y dos ajustes para que el calor no engañe:
 *  - el calor queda dentro de la caja de su elemento (se difumina apenas fuera), así una caja grande
 *    no tiñe a sus vecinos;
 *  - en una persona se concentra en la cabeza (la mayor parte) y deja un resto menor en el cuerpo,
 *    en lugar de centrarse en el pecho.
 */
export function attentionField(aois: Aoi[], gw: number, gh: number, aspect = 1): Float32Array {
  const acc = new Float32Array(gw * gh);
  const maxW = Math.max(1e-6, ...aois.map((a) => a.attention));
  const m = Math.max(1, gw * EDGE_SOFTNESS);
  for (const a of aois) {
    if (a.attention <= 0) continue;
    const [x0, y0, x1, y1] = a.box;
    const bx0 = x0 * gw, bx1 = x1 * gw, by0 = y0 * gh, by1 = y1 * gh;
    const w = bx1 - bx0, h = by1 - by0;
    // Sigma mínimo ~2.5 % del ancho para que cajas pequeñas sigan visibles.
    const minSx = gw * 0.025;
    const minSy = (gh * 0.025) / Math.max(aspect, 1e-6);
    const amp = a.attention / maxW;
    const cx = (bx0 + bx1) / 2;
    const bells =
      a.kind === "person"
        ? [
            { cx, cy: by0 + h * HEAD_FRACTION, sx: Math.max(minSx, w * 0.22), sy: Math.max(minSy, h * 0.14), amp },
            { cx, cy: (by0 + by1) / 2 + h * 0.1, sx: Math.max(minSx, w / 3.2), sy: Math.max(minSy, h / 3.2), amp: amp * 0.4 },
          ]
        : [{ cx, cy: (by0 + by1) / 2, sx: Math.max(minSx, w / 3.2), sy: Math.max(minSy, h / 3.2), amp }];
    const xmin = Math.max(0, Math.floor(bx0 - 3 * m)), xmax = Math.min(gw - 1, Math.ceil(bx1 + 3 * m));
    const ymin = Math.max(0, Math.floor(by0 - 3 * m)), ymax = Math.min(gh - 1, Math.ceil(by1 + 3 * m));
    for (let y = ymin; y <= ymax; y++) {
      const dyOut = Math.max(by0 - (y + 0.5), 0, y + 0.5 - by1);
      for (let x = xmin; x <= xmax; x++) {
        const dxOut = Math.max(bx0 - (x + 0.5), 0, x + 0.5 - bx1);
        const mask = Math.exp(-(dxOut * dxOut + dyOut * dyOut) / (2 * m * m));
        if (mask < 1e-3) continue;
        let v = 0;
        for (const b of bells) v += b.amp * Math.exp(-((x + 0.5 - b.cx) ** 2 / (2 * b.sx * b.sx) + (y + 0.5 - b.cy) ** 2 / (2 * b.sy * b.sy)));
        acc[y * gw + x] += v * mask;
      }
    }
  }
  let max = 0;
  for (const v of acc) if (v > max) max = v;
  if (max > 0) for (let i = 0; i < acc.length; i++) acc[i] = (acc[i] / max) ** 0.85;
  return acc;
}

/** Escala oficial Aesteros (8 pasos de crema cálida #FFF7E6 a ámbar #FFB000 y brasa #8A2C00). */
const HEAT_STOPS: readonly (readonly [number, number, number])[] = [
  [255, 247, 230], // --aesteros-calor-1 (#fff7e6)
  [255, 228, 179], // --aesteros-calor-2 (#ffe4b3)
  [255, 203, 102], // --aesteros-calor-3 (#ffcb66)
  [255, 176, 0],   // --aesteros-calor-4 (#ffb000)
  [255, 140, 0],   // --aesteros-calor-5 (#ff8c00)
  [255, 106, 0],   // --aesteros-calor-6 (#ff6a00)
  [214, 75, 0],    // --aesteros-calor-7 (#d64b00)
  [138, 44, 0],    // --aesteros-calor-8 (#8a2c00)
];

/**
 * Color del mapa de calor. Por debajo del umbral es transparente y la opacidad crece gradualmente
 * desde ahí hasta ~85 % (217) para conservar contraste sobre fondos claros y oscuros.
 */
export function heatColor(v: number, threshold = 0.22): [number, number, number, number] {
  if (v <= threshold) return [0, 0, 0, 0];
  const t = Math.min(1, Math.max(0, (v - threshold) / (1 - threshold)));
  const seg = t * (HEAT_STOPS.length - 1);
  const i = Math.min(HEAT_STOPS.length - 2, Math.floor(seg));
  const f = seg - i;
  const [r0, g0, b0] = HEAT_STOPS[i];
  const [r1, g1, b1] = HEAT_STOPS[i + 1];
  const alpha = 0.85 * Math.min(1, t * 2.2);
  return [Math.round(r0 + (r1 - r0) * f), Math.round(g0 + (g1 - g0) * f), Math.round(b0 + (b1 - b0) * f), Math.round(alpha * 255)];
}
