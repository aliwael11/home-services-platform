import { currentAdmin } from "./current-admin";

/** D2 placeholder until orders exist (Sprint 3). */
export default async function OverviewPage() {
  const admin = await currentAdmin();
  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold">أهلاً {admin.fullName ?? ""}</h1>
      <div className="mt-6 rounded-2xl border border-outline bg-surface p-8">
        <p className="font-semibold">لا توجد طلبات بعد</p>
        <p className="mt-2 text-muted">ستظهر هنا طلبات العملاء عند إطلاق الحجز من التطبيق.</p>
      </div>
    </div>
  );
}
