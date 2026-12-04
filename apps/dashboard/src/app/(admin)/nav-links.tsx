"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isCurrentSection, NAV } from "@/lib/nav";

/** The sidebar; needs the URL to mark the current section, so it runs in the browser. */
export function NavLinks({ newOrders }: { newOrders: number | null }) {
  const pathname = usePathname();
  return (
    <>
      {NAV.map(({ label, href }) => {
        if (!href) {
          return (
            <span key={label} className="flex items-center justify-between rounded-xl px-4 py-3 text-muted">
              {label}
              <span className="text-xs">قريباً</span>
            </span>
          );
        }
        const current = isCurrentSection(href, pathname);
        return (
          <Link
            key={label}
            href={href}
            aria-current={current ? "page" : undefined}
            className={`flex items-center justify-between rounded-xl px-4 py-3 ${
              current ? "bg-primary-soft font-semibold text-primary" : "text-ink hover:bg-background"
            }`}
          >
            {label}
            {href === "/orders" && !!newOrders && (
              <span
                className="grid h-6 min-w-6 place-items-center rounded-full bg-primary px-1.5 text-xs text-white"
                aria-label={`${newOrders} طلبات جديدة`}
                data-testid="new-orders-badge"
              >
                {newOrders}
              </span>
            )}
          </Link>
        );
      })}
    </>
  );
}
