"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { authClient } from "@/lib/auth/client";

export function LogoutButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      aria-label="Uitloggen"
      title="Uitloggen"
      onClick={async () => {
        await authClient.signOut();
        router.replace("/login");
        router.refresh();
      }}
      className="grid size-10 place-items-center rounded-full bg-surface text-muted ring-1 ring-line transition-[background-color,color,transform] hover:bg-text hover:text-bg active:scale-95"
    >
      <LogOut className="size-[18px]" strokeWidth={1.8} />
    </button>
  );
}
