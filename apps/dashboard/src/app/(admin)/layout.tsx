import Link from "next/link";
import { Logo } from "@/app/logo";
import { countNewOrders } from "@/lib/orders/api";
import { logout } from "./actions";
import { currentAdmin } from "./current-admin";

const soon = ["الخدمات والأسعار", "الفرق", "التقارير"];

/** Shell for every admin page: sidebar + top bar with the admin's name and logout. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await currentAdmin();
  // The badge is a nice-to-have: if it fails, the page still loads.
  const newOrders = await countNewOrders().catch(() => null);

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-64 shrink-0 border-e border-outline bg-surface p-6 md:block">
        <Logo />
        <nav className="mt-10 space-y-1" aria-label="القائمة الرئيسية">
          <Link
            href="/orders"
            aria-current="page"
            className="flex items-center justify-between rounded-xl bg-primary-soft px-4 py-3 font-semibold text-primary"
          >
            الطلبات
            {!!newOrders && (
              <span
                className="grid h-6 min-w-6 place-items-center rounded-full bg-primary px-1.5 text-xs text-white"
                aria-label={`${newOrders} طلبات جديدة`}
                data-testid="new-orders-badge"
              >
                {newOrders}
              </span>
            )}
          </Link>
          {soon.map((label) => (
            <span key={label} className="flex items-center justify-between rounded-xl px-4 py-3 text-muted">
              {label}
              <span className="text-xs">قريباً</span>
            </span>
          ))}
        </nav>
      </aside>
      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-outline bg-surface px-8 py-4">
          <div>
            <p className="font-semibold">{admin.fullName ?? "مدير النظام"}</p>
            <p dir="ltr" className="text-end text-sm text-muted">
              {admin.email}
            </p>
          </div>
          <form action={logout}>
            <button
              type="submit"
              className="rounded-xl border border-outline px-4 py-2 text-sm font-medium text-error transition hover:bg-error-soft"
            >
              تسجيل الخروج
            </button>
          </form>
        </header>
        <main className="flex-1 p-8">{children}</main>
      </div>
    </div>
  );
}
