"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { ApiError } from "@/lib/api";
import { errorMessage } from "@/lib/messages";
import * as catalog from "@/lib/services/api";
import {
  type Errors,
  type OptionField,
  parseOptionForm,
  parseServiceForm,
  type ServiceField,
} from "@/lib/services/form";

/** Form state shared by the service and option forms. */
export interface FormState<F extends string> {
  /** What was typed, so a failed submit keeps it. */
  values: Record<string, string>;
  /** Bumped per submit: fields re-mount with `values` after React resets the form. */
  attempt: number;
  errors?: Errors<F>;
  error?: string;
}
export type ServiceFormState = FormState<ServiceField | OptionField>;
export type OptionFormState = FormState<OptionField> & { saved?: boolean };

const uuid = z.uuid();
const values = (form: FormData) =>
  Object.fromEntries([...form.entries()].map(([k, v]) => [k, String(v)])) as Record<string, string>;
const codeOf = (e: unknown) => (e instanceof ApiError ? e.code : "UNKNOWN_ERROR");

function refresh() {
  revalidatePath("/services");
}

/** US-17: add a service with its first option, or edit one when the form carries its id. */
export async function saveService(prev: ServiceFormState, form: FormData): Promise<ServiceFormState> {
  const state = { values: values(form), attempt: prev.attempt + 1 };
  const id = form.get("id");
  const service = parseServiceForm(form);
  const option = id ? null : parseOptionForm(form, "option.");
  if (!service.ok || (option && !option.ok)) {
    return {
      ...state,
      errors: { ...(service.ok ? {} : service.errors), ...(option && !option.ok ? option.errors : {}) },
    };
  }

  let category = service.data.category;
  try {
    if (id) category = (await catalog.updateService(uuid.parse(id), service.data)).category;
    // Without an id the first option was parsed above and is valid.
    else if (option?.ok) await catalog.createService({ ...service.data, options: [option.data] });
  } catch (e) {
    if (e instanceof z.ZodError) return { ...state, error: errorMessage("NOT_FOUND") };
    const code = codeOf(e);
    // Shown next to the field that can fix it.
    if (code === "SERVICE_SLUG_TAKEN") return { ...state, errors: { slug: errorMessage(code) } };
    if (code === "SERVICE_HAS_ACTIVE_ORDERS") return { ...state, errors: { category: errorMessage(code) } };
    return { ...state, error: errorMessage(code) };
  }
  refresh();
  redirect(`/services?category=${category}`);
}

/** US-18: show or hide a service; customers see the change at once (BR-06). */
export async function setServiceVisible(form: FormData): Promise<void> {
  await catalog.updateService(uuid.parse(form.get("id")), { isVisible: form.get("isVisible") === "true" });
  refresh();
}

/** Soft delete: old orders keep the service. */
export async function removeService(form: FormData): Promise<void> {
  await catalog.deleteService(uuid.parse(form.get("id")));
  refresh();
  redirect(`/services?category=${String(form.get("category") ?? "")}`);
}

/**
 * Add an option, or edit one when the form carries `optionId`; its "حذف" button sends
 * `intent=delete`. A new price only affects new orders (BR-03).
 */
export async function saveOption(prev: OptionFormState, form: FormData): Promise<OptionFormState> {
  const state = { values: values(form), attempt: prev.attempt + 1 };
  if (form.get("intent") === "delete") return removeOption(state, form);
  const parsed = parseOptionForm(form);
  if (!parsed.ok) return { ...state, errors: parsed.errors };
  try {
    const serviceId = uuid.parse(form.get("serviceId"));
    const optionId = form.get("optionId");
    if (optionId) await catalog.updateOption(serviceId, uuid.parse(optionId), parsed.data);
    else await catalog.addOption(serviceId, parsed.data);
  } catch (e) {
    return { ...state, error: errorMessage(e instanceof z.ZodError ? "NOT_FOUND" : codeOf(e)) };
  }
  refresh();
  // A new option form starts empty again; an edited one keeps the saved values.
  return form.get("optionId") ? { ...state, saved: true } : { values: {}, attempt: state.attempt, saved: true };
}

/** Soft-deletes an option; the last one stays (SERVICE_NEEDS_OPTION). */
async function removeOption(state: OptionFormState, form: FormData): Promise<OptionFormState> {
  try {
    await catalog.deleteOption(uuid.parse(form.get("serviceId")), uuid.parse(form.get("optionId")));
  } catch (e) {
    return { ...state, error: errorMessage(e instanceof z.ZodError ? "NOT_FOUND" : codeOf(e)) };
  }
  refresh();
  return state;
}
