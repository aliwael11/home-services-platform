"use client";

import { LoadError } from "./load-error";

/**
 * Errors that (admin)/error.tsx can't catch, because they happen in the admin layout itself:
 * loading the logged-in admin fails when the API is down (test plan TP-74).
 */
export default function RootError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex min-h-screen items-center justify-center p-8">
      <LoadError error={error} reset={reset} />
    </main>
  );
}
