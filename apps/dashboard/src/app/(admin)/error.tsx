"use client";

import { LoadError } from "../load-error";

/** A failed load inside the admin shell: the menu stays, the page shows the error. */
export default function AdminError({ reset }: { error: Error; reset: () => void }) {
  return <LoadError reset={reset} />;
}
