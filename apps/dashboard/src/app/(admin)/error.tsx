"use client";

/** Any failed load inside the admin shell (e.g. the API is down): say so and offer a retry. */
export default function AdminError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="max-w-xl rounded-2xl border border-outline bg-surface p-8" role="alert">
      <p className="text-lg font-bold">تعذر تحميل البيانات</p>
      <p className="mt-2 text-muted">تأكد من الاتصال ثم حاول مرة أخرى.</p>
      <button
        type="button"
        onClick={reset}
        className="mt-4 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-light"
      >
        إعادة المحاولة
      </button>
    </div>
  );
}
