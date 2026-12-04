import Link from "next/link";

export default function OrderNotFound() {
  return (
    <div className="max-w-xl rounded-2xl border border-outline bg-surface p-8">
      <p className="text-lg font-bold">الطلب غير موجود</p>
      <p className="mt-2 text-muted">ربما الرابط غير صحيح.</p>
      <Link href="/orders" className="mt-4 inline-block font-semibold text-primary hover:underline">
        الرجوع إلى الطلبات
      </Link>
    </div>
  );
}
