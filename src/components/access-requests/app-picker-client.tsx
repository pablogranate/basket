"use client";

import { useState, type ReactNode } from "react";
import { ReceiptText, Video } from "lucide-react";
import { TarjetaConCasilla } from "basket-tv-ui";

import { Button } from "@/components/ui/button";
import { PICKABLE_REQUEST_APPS } from "@/lib/acceso/catalog";

const ICONS: Record<(typeof PICKABLE_REQUEST_APPS)[number]["app"], ReactNode> = {
  portal: <Video className="size-5" />,
  facturacion: <ReceiptText className="size-5" />,
};

// A plain GET to /no-access?app=…&app=…: the page then shows the form for
// what was ticked.
export function AppPickerClient() {
  const [picked, setPicked] = useState<ReadonlyArray<string>>([]);

  return (
    <form method="get" action="/no-access" className="space-y-3 text-left">
      {PICKABLE_REQUEST_APPS.map(({ app, label }) => (
        <TarjetaConCasilla
          key={app}
          name="app"
          value={app}
          texto={label}
          icono={ICONS[app]}
          checked={picked.includes(app)}
          onChange={(event) =>
            setPicked((current) =>
              event.target.checked
                ? [...current, app]
                : current.filter((key) => key !== app),
            )
          }
        />
      ))}
      <Button type="submit" className="mt-2 w-full" disabled={picked.length === 0}>
        Continuar
      </Button>
    </form>
  );
}
