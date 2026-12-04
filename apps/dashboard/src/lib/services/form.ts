import { z } from "zod";
import { sarToHalalas } from "../orders/status-actions";
import { SERVICE_CATEGORIES } from "../orders/types";
import type { OptionInput, ServiceInput } from "./types";

/** Field names used in the forms and their error maps. */
export type ServiceField = "category" | "slug" | "nameAr" | "nameEn" | "descriptionAr" | "descriptionEn" | "icon";
export type OptionField = "labelAr" | "labelEn" | "price";
export type Errors<F extends string> = Partial<Record<F, string>>;
type Parsed<T, F extends string> = { ok: true; data: T } | { ok: false; errors: Errors<F> };

const text = (form: FormData, name: string) => String(form.get(name) ?? "").trim();

/** Same limits as the API's ServiceInput, so most mistakes never leave the dashboard. */
const serviceSchema = z.object({
  category: z.enum(SERVICE_CATEGORIES, "اختر القسم"),
  slug: z
    .string()
    .min(1, "اكتب المعرّف")
    .max(60, "المعرّف أطول من 60 حرفاً")
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "حروف إنجليزية صغيرة وأرقام وشرطات فقط، مثل water-tank-cleaning"),
  nameAr: z.string().min(2, "الاسم من حرفين على الأقل").max(100, "الاسم أطول من 100 حرف"),
  nameEn: z.string().min(2, "الاسم من حرفين على الأقل").max(100, "الاسم أطول من 100 حرف"),
  descriptionAr: z.string().min(1, "اكتب الوصف").max(1000, "الوصف أطول من 1000 حرف"),
  descriptionEn: z.string().min(1, "اكتب الوصف").max(1000, "الوصف أطول من 1000 حرف"),
  icon: z
    .string()
    .max(40, "اسم الأيقونة أطول من 40 حرفاً")
    .regex(/^[a-z0-9_]*$/, "اسم أيقونة من Material Symbols، مثل water_drop"),
});

const optionSchema = z.object({
  labelAr: z.string().min(2, "الاسم من حرفين على الأقل").max(100, "الاسم أطول من 100 حرف"),
  labelEn: z.string().min(2, "الاسم من حرفين على الأقل").max(100, "الاسم أطول من 100 حرف"),
});

function errorsOf<F extends string>(issues: z.core.$ZodIssue[]): Errors<F> {
  const errors: Errors<F> = {};
  for (const issue of issues) errors[issue.path[0] as F] ??= issue.message;
  return errors;
}

/** The service fields of the add/edit form. A blank icon means none. */
export function parseServiceForm(form: FormData): Parsed<ServiceInput, ServiceField> {
  const parsed = serviceSchema.safeParse({
    category: form.get("category") ?? undefined,
    slug: text(form, "slug").toLowerCase(),
    nameAr: text(form, "nameAr"),
    nameEn: text(form, "nameEn"),
    descriptionAr: text(form, "descriptionAr"),
    descriptionEn: text(form, "descriptionEn"),
    icon: text(form, "icon"),
  });
  if (!parsed.success) return { ok: false, errors: errorsOf(parsed.error.issues) };
  const d = parsed.data;
  return {
    ok: true,
    data: {
      category: d.category,
      slug: d.slug,
      name: { ar: d.nameAr, en: d.nameEn },
      description: { ar: d.descriptionAr, en: d.descriptionEn },
      icon: d.icon || null,
    },
  };
}

/**
 * An option's fields, with an optional name prefix (the add-service form carries its first
 * option as `option.labelAr` …). "After inspection" is a checkbox; otherwise the price is required.
 */
export function parseOptionForm(form: FormData, prefix = ""): Parsed<OptionInput, OptionField> {
  const parsed = optionSchema.safeParse({
    labelAr: text(form, `${prefix}labelAr`),
    labelEn: text(form, `${prefix}labelEn`),
  });
  const errors: Errors<OptionField> = parsed.success ? {} : errorsOf(parsed.error.issues);

  let priceAmount: number | null = null;
  if (form.get(`${prefix}inspection`) !== "on") {
    const raw = text(form, `${prefix}price`);
    const halalas = raw ? sarToHalalas(raw) : null;
    if (halalas === null) {
      errors.price = raw ? "اكتب السعر بالريال، مثل 150 أو 150.50 (حتى 100,000)" : "اكتب السعر، أو اختر «بعد المعاينة»";
    } else priceAmount = halalas;
  }
  if (!parsed.success || errors.price) return { ok: false, errors };
  return { ok: true, data: { label: { ar: parsed.data.labelAr, en: parsed.data.labelEn }, priceAmount } };
}

/** Halalas → the text an admin types back ("150", "150.5"). Empty for "after inspection". */
export const priceInputValue = (amount: number | null) => (amount === null ? "" : String(amount / 100));
