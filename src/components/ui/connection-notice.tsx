import Link from "next/link";
import { PlugZap } from "lucide-react";
import type { ConnectionInfo } from "@/lib/connections";

/** Duidelijke melding als WooCommerce (nog) niet gekoppeld is (CLAUDE.md §19). */
export function ConnectionNotice({ connection }: { connection: ConnectionInfo }) {
  if (connection.state === "connected") return null;
  const error = connection.state === "error";
  return (
    <div className="mb-6 flex flex-col gap-3 rounded-2xl bg-surface p-4 ring-1 ring-line sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <span className={`mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl ${error ? "bg-negative-soft text-negative" : "bg-warning-soft text-warning"}`}>
          <PlugZap className="size-4" />
        </span>
        <div>
          <p className="text-sm font-semibold">
            {error ? `${connection.name}: verbinding mislukt` : `${connection.name} is nog niet gekoppeld`}
          </p>
          <p className="mt-0.5 text-xs text-muted">
            Er worden daarom nog geen webshopgegevens getoond. {connection.detail}
          </p>
        </div>
      </div>
      <Link href="/settings" className="shrink-0 self-start rounded-full bg-surface-3 px-4 py-2 text-xs font-medium ring-1 ring-line-strong transition-colors hover:bg-text hover:text-bg sm:self-auto">
        Naar koppelingen
      </Link>
    </div>
  );
}
