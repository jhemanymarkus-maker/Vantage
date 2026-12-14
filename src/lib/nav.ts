import {
  LayoutGrid, ShoppingBag, Package, Users, LineChart, Wallet, Workflow, Settings,
  type LucideIcon,
} from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon; mobile?: boolean };

// Navigatiestructuur volgens CLAUDE.md §4
export const NAV: NavItem[] = [
  { href: "/", label: "Dashboard", icon: LayoutGrid, mobile: true },
  { href: "/orders", label: "Orders", icon: ShoppingBag, mobile: true },
  { href: "/products", label: "Products", icon: Package, mobile: true },
  { href: "/customers", label: "Customers", icon: Users },
  { href: "/analytics", label: "Analytics", icon: LineChart, mobile: true },
  { href: "/financials", label: "Financials", icon: Wallet },
  { href: "/automation", label: "Automation", icon: Workflow },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
}
