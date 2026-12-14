import Link from "next/link";
import { PlugZap } from "lucide-react";
import type { ConnectionInfo } from "@/lib/connections";

/** Duidelijke melding als WooCommerce (nog) niet gekoppeld is (CLAUDE.md §19). */
export function ConnectionNotice({ connection }: { connection: ConnectionInfo }) {
  if (connection.state === "connected") return null;
  const error = connection.state === "error";
  return (
    <div className="mb-6 flex flex-col gap-3 glass rise rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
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
      <Link href="/settings" className="btn-glass shrink-0 self-start rounded-full px-4 py-2 text-xs font-medium transition-colors hover:bg-text hover:text-bg sm:self-auto">
        Naar koppelingen
      </Link>
    </div>
  );
}
