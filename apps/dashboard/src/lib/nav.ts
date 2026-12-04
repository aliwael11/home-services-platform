/** Sidebar entries; `href: null` = not built yet ("قريباً"). */
export const NAV = [
  { label: "الطلبات", href: "/orders" },
  { label: "الخدمات والأسعار", href: "/services" },
  { label: "الفرق", href: "/teams" },
  { label: "التقارير", href: "/reports" },
] as const;

/** Whether a sidebar link is the current section: `/orders/123` is still under "الطلبات". */
export const isCurrentSection = (href: string, pathname: string) =>
  pathname === href || pathname.startsWith(`${href}/`);
