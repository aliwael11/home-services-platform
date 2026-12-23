import Link from "next/link";

/** One key number (D2 and D6). With `href`, the whole card opens the orders or report behind it. */
export function Kpi({
  label,
  value,
  testId,
  accent,
  href,
}: {
  label: string;
  value: string;
  testId: string;
  accent?: boolean;
  href?: string;
}) {
  return (
    <li
      className={`relative rounded-2xl border border-outline bg-surface p-6 ${href ? "transition focus-within:border-primary hover:border-primary" : ""}`}
      data-testid={testId}
    >
      <p className="text-muted">
        {href ? (
          <Link href={href} className="outline-none after:absolute after:inset-0">
            {label}
          </Link>
        ) : (
          label
        )}
      </p>
      <p className={`mt-3 text-3xl font-bold ${accent ? "text-primary" : ""}`}>{value}</p>
    </li>
  );
}
