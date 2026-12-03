import { Logo } from "@/app/logo";
import { logout } from "./actions";
import { currentAdmin } from "./current-admin";

const nav = [
  { label: "الطلبات", soon: false },
  { label: "الخدمات والأسعار", soon: true },
  { label: "الفرق", soon: true },
  { label: "التقارير", soon: true },
];

/** Shell for every admin page: sidebar + top bar with the admin's name and logout. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await currentAdmin();

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-64 shrink-0 border-e border-outline bg-surface p-6 md:block">
        <Logo />
        <nav className="mt-10 space-y-1" aria-label="القائمة الرئيسية">
          {nav.map((item, i) => (
            <span
              key={item.label}
              aria-current={i === 0 ? "page" : undefined}
              className={`flex items-center justify-between rounded-xl px-4 py-3 ${
                i === 0 ? "bg-primary-soft font-semibold text-primary" : "text-muted"
              }`}
            >
              {item.label}
              {item.soon && <span className="text-xs">قريباً</span>}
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
