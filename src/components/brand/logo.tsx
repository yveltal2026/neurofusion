import { BrandImage } from "./brand-image";

export type LogoVariant = "full" | "short" | "ico" | "animated";
export type LogoInk = "color" | "negro" | "crema" | "blanco";
export type LogoEdition = "campus" | "pro" | "lite";

export function Logo({
  width = 140,
  tone = "auto",
  variant,
  ink = "color",
  edition,
  decorative = false,
  className = "",
}: {
  width?: number;
  tone?: "auto" | "deep";
  variant?: LogoVariant;
  ink?: LogoInk;
  edition?: LogoEdition;
  decorative?: boolean;
  className?: string;
}) {
  const symbol = variant === "ico" || (variant === undefined && width < 96);
  const animated = variant === "animated";
  const w = Math.max(width, 24);
  const alt = decorative ? "" : edition ? `Aesteros ${edition}` : "Aesteros";

  if (edition && !symbol && !animated) {
    const h = Math.round((w * 200) / 1365);
    return (
      <BrandImage
        light={`/brand/aesteros/ediciones/aesteros-${edition}-claro.svg`}
        dark={`/brand/aesteros/ediciones/aesteros-${edition}-oscuro.svg`}
        tone={tone}
        alt={alt}
        width={w}
        height={h}
        className={`inline-flex ${className}`}
      />
    );
  }

  if (ink !== "color" && !animated) {
    const tintaInk = symbol && ink === "blanco" ? "crema" : ink;
    const file = symbol
      ? `/brand/aesteros/aesteros-simbolo-tinta-${tintaInk}.svg`
      : `/brand/aesteros/aesteros-logo-tinta-${tintaInk}.svg`;
    const h = symbol
      ? Math.round((w * 2) / 3)
      : Math.round((w * 332.96) / 1365.22);
    return (
      <BrandImage
        light={file}
        dark={file}
        tone={tone}
        alt={alt}
        width={w}
        height={h}
        className={`inline-flex ${className}`}
      />
    );
  }

  const h = symbol
    ? Math.round((w * 2) / 3)
    : animated
      ? Math.round((w * 233) / 1265.2)
      : Math.round((w * 332.96) / 1365.22);

  const img = (theme: "claro" | "oscuro") =>
    animated
      ? `/brand/aesteros/aesteros-logo-animado-${theme}.svg`
      : symbol
        ? `/brand/aesteros/aesteros-simbolo-${theme}.svg`
        : `/brand/aesteros/aesteros-logo-${theme}.svg`;

  return (
    <BrandImage
      light={img("claro")}
      dark={img("oscuro")}
      tone={tone}
      alt={alt}
      width={w}
      height={h}
      className={`inline-flex ${className}`}
    />
  );
}
