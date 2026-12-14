import { Compass } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";

export default function NotFound() {
  return <EmptyState icon={Compass} title="Pagina niet gevonden" description="Deze pagina bestaat niet (meer)." action={{ label: "Naar dashboard", href: "/" }} />;
}
