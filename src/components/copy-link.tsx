"use client";

import { useState } from "react";
import { Icon } from "@/components/brand/icon";
import { Button } from "@/components/ui/button";
import { playUiSound } from "@/lib/brand-sound";

export function CopyLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      playUiSound("ui-confirmar");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Sin permiso de portapapeles: el usuario puede seleccionar el texto manualmente.
      setCopied(false);
    }
  }

  return (
    <div className="flex gap-2">
      <input
        readOnly
        value={url}
        aria-label="Liga para participantes del estudio"
        onFocus={(e) => e.currentTarget.select()}
        className="min-h-11 min-w-0 flex-1 rounded-md border border-control bg-background px-3 text-xs"
      />
      <Button type="button" variant="secondary" onClick={copy}>
        <Icon name={copied ? "check" : "liga"} ink="tinta" className="size-4" />
        {copied ? "¡Copiada!" : "Copiar"}
      </Button>
    </div>
  );
}
