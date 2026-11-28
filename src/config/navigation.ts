import {
  Activity,
  BookHeart,
  ClipboardList,
  FileText,
  HeartPulse,
  LayoutDashboard,
  MapPin,
  Pill,
  PersonStanding,
  Settings,
  Sparkles,
  Stethoscope,
  Users,
  Leaf,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  key: string; // i18n key under nav.*
  href: string;
  icon: LucideIcon;
  children?: NavItem[];
}

/** Mirrors the product structure: Overview … Settings. */
export const NAV_ITEMS: NavItem[] = [
  { key: "overview", href: "/dashboard", icon: LayoutDashboard },
  { key: "assistant", href: "/assistant", icon: Sparkles },
  { key: "symptoms", href: "/symptoms", icon: PersonStanding },
  {
    key: "myHealth",
    href: "/health",
    icon: HeartPulse,
    children: [
      { key: "journal", href: "/health/journal", icon: BookHeart },
      { key: "symptomHistory", href: "/health/symptoms", icon: ClipboardList },
      { key: "medicationHistory", href: "/health/medications", icon: Pill },
      { key: "reports", href: "/health/reports", icon: FileText },
    ],
  },
  { key: "medicines", href: "/medicines", icon: Stethoscope },
  { key: "healthcare", href: "/healthcare", icon: MapPin },
  { key: "wellness", href: "/wellness", icon: Leaf },
  { key: "family", href: "/family", icon: Users },
  { key: "settings", href: "/settings", icon: Settings },
];

/** Compact bottom navigation for phones. */
export const MOBILE_NAV: NavItem[] = [
  { key: "home", href: "/dashboard", icon: LayoutDashboard },
  { key: "symptoms", href: "/symptoms", icon: PersonStanding },
  { key: "assistant", href: "/assistant", icon: Sparkles },
  { key: "journal", href: "/health/journal", icon: Activity },
];
