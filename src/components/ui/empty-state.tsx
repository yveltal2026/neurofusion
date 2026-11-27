import type { ReactNode } from "react";
import type { IconName } from "@/components/brand/icon";
import { BrandIllustration, type IllustrationName } from "@/components/brand/illustration";
import { IconTile } from "./icon-tile";

/** Estado vacío que enseña el siguiente paso: ilustración o icono, qué falta y, si aplica, la acción que lo resuelve. */
export function EmptyState({
  icon,
  illustration,
  title,
  headingLevel = "h2",
  children,
  action,
}: {
  icon: IconName;
  illustration?: IllustrationName;
  title: string;
  headingLevel?: "h2" | "h3";
  children?: ReactNode;
  action?: ReactNode;
}) {
  const Heading = headingLevel;
  return (
    <div className="flex flex-col items-center gap-3 rounded-[18px] border border-dashed border-accent-ink/25 bg-surface-muted/45 px-6 py-10 text-center">
      {illustration ? (
        <BrandIllustration name={illustration} className="w-36 shrink-0" />
      ) : (
        <IconTile name={icon} size="lg" />
      )}
      <Heading className="text-xl font-semibold">{title}</Heading>
      {children ? <div className="max-w-md text-sm text-muted">{children}</div> : null}
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}
