"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RefreshCw } from "lucide-react";
import { syncNow } from "@/lib/store/actions";
import { Button } from "@/components/ui/button";

export function SyncButton({ label = "Nu synchroniseren" }: { label?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <div className="flex flex-col items-start gap-2 sm:items-end">
      <Button variant="primary" disabled={pending} onClick={() => start(async () => {
        setMsg(null);
        const r = await syncNow();
        setMsg({ ok: !!r?.ok, text: r?.message ?? "" });
        router.refresh();
      })}>
        {pending ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
        {pending ? "Bezig met ophalen…" : label}
      </Button>
      {msg && <p role={msg.ok ? "status" : "alert"} className={`max-w-xs text-xs ${msg.ok ? "text-positive" : "text-negative"}`}>{msg.text}</p>}
    </div>
  );
}
