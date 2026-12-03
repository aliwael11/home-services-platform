import type { Metadata } from "next";
import { Logo } from "@/app/logo";
import { safeRedirectPath } from "@/lib/redirect";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "تسجيل الدخول · التميز" };

/** D1 · US-12: staff login. */
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string }>;
}) {
  const { from } = await searchParams;

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <section className="flex items-center justify-center p-6 lg:order-2">
        <div className="w-full max-w-md rounded-2xl border border-outline bg-surface p-8 shadow-sm">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>
          <h1 className="text-2xl font-bold">تسجيل دخول الموظفين</h1>
          <p className="mt-2 mb-8 text-muted">أدخل بيانات حسابك للوصول إلى لوحة التحكم</p>
          <LoginForm from={safeRedirectPath(from)} />
        </div>
      </section>
      <aside className="hidden flex-col justify-between bg-primary p-12 text-white lg:flex">
        <Logo inverted />
        <div className="max-w-lg">
          <h2 className="text-4xl font-bold">لوحة إدارة العمليات</h2>
          <p className="mt-4 text-lg leading-relaxed text-white/80">
            إدارة متكاملة لطلبات التنظيف، مكافحة الحشرات، وتركيب طارد الحمام، وتوزيع الفرق الميدانية في
            جميع مدن منطقة عسير.
          </p>
        </div>
        <p className="text-sm text-white/60">© التميز للخدمات المنزلية</p>
      </aside>
    </main>
  );
}
