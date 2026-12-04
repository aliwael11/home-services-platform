/** Shared input look and labelled field wrapper for the services forms. */
export const input =
  "w-full rounded-xl border border-outline bg-background px-3 py-2.5 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary-soft aria-invalid:border-error";

export function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-sm text-error">
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-muted">{hint}</p>
      )}
    </div>
  );
}

/** Price in SAR, or the "after inspection" box (BR-07). */
export function PriceFields({
  idPrefix,
  namePrefix = "",
  price,
  inspection,
  error,
}: {
  idPrefix: string;
  namePrefix?: string;
  price: string;
  inspection: boolean;
  error?: string;
}) {
  return (
    <Field id={`${idPrefix}-price`} label="السعر (ريال، شامل الضريبة)" error={error}>
      <div className="flex items-center gap-3">
        <input
          id={`${idPrefix}-price`}
          name={`${namePrefix}price`}
          defaultValue={price}
          inputMode="decimal"
          dir="ltr"
          placeholder="150"
          aria-invalid={!!error}
          aria-describedby={error ? `${idPrefix}-price-error` : undefined}
          className={`${input} min-w-0 flex-1 text-end`}
        />
        <label className="flex shrink-0 items-center gap-1.5 text-sm">
          <input type="checkbox" name={`${namePrefix}inspection`} defaultChecked={inspection} className="h-4 w-4" />
          بعد المعاينة
        </label>
      </div>
    </Field>
  );
}
