"use client";

import { captureException } from "@sentry/browser";
import { useRouter } from "next/navigation";
import { useEffect, useTransition } from "react";

/**
 * A failed server load (for example, the API is down). "Try again" asks the server to render
 * the page again (router.refresh) and then clears the error; reset() alone would re-render
 * the same failed result.
 *
 * An error from the server has a digest and was reported there (instrumentation.ts). One without
 * it happened in this browser, and React does not pass it on, so it is reported here.
 */
export function LoadError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  useEffect(() => {
    if (!error.digest) captureException(error);
  }, [error]);
  return (
    <div className="max-w-xl rounded-2xl border border-outline bg-surface p-8" role="alert">
      <p className="text-lg font-bold">تعذر تحميل البيانات</p>
      <p className="mt-2 text-muted">تأكد من الاتصال ثم حاول مرة أخرى.</p>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(() => {
            router.refresh();
            reset();
          })
        }
        className="mt-4 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-light disabled:opacity-60"
      >
        {pending ? "جارٍ المحاولة…" : "إعادة المحاولة"}
      </button>
    </div>
  );
}
