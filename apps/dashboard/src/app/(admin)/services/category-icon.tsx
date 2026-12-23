import type { ServiceCategory } from "@/lib/orders/types";

/** Simple line drawings on a 24 px grid: a broom, a bug and a bird. */
const PATHS: Record<ServiceCategory, string> = {
  CLEANING: "M12 3v8M8 11h8l2 10H6zM10 17v4M14 17v4",
  PEST_CONTROL:
    "M8 11a4 4 0 0 1 8 0v4a4 4 0 0 1-8 0zM9.5 8a2.5 2.5 0 0 1 5 0M12 11v8M8 13H4M20 13h-4M8 10 5 7M16 10l3-3M8 16l-3 3M16 16l3 3",
  PIGEON_CONTROL: "M3 18h9a6 6 0 0 0 6-6V9l3-1.5L18 6a3.5 3.5 0 0 0-6 2.5V10zM8 14.5c2 .5 4-.5 5-2.5M10 18v3M13 18v3",
};

/** Decorative: the service name is next to it. */
export function CategoryIcon({ category }: { category: ServiceCategory }) {
  return (
    <span
      aria-hidden
      data-icon={category}
      className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary"
    >
      <svg
        viewBox="0 0 24 24"
        className="h-6 w-6"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={PATHS[category]} />
      </svg>
    </span>
  );
}
