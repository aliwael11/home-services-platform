import { describe, expect, it } from "vitest";
import { parseTeamForm } from "../teams/form";

const CITY = "01a23e20-7028-715e-a834-d7556b04eb21";

const form = (fields: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
};

describe("parseTeamForm", () => {
  it("reads a valid team and trims the name", () => {
    expect(parseTeamForm(form({ name: "  فريق التنظيف 3 ", category: "CLEANING", cityId: CITY }))).toEqual({
      ok: true,
      data: { name: "فريق التنظيف 3", category: "CLEANING", cityId: CITY, phone: null },
    });
  });

  it.each([
    ["0500000101", "0500000101"],
    [" 050 000-0101 ", "0500000101"],
    ["+966 50 000 0101", "+966500000101"],
    ["  ", null],
  ])("reads the work number %j as %j (US-29)", (typed, phone) => {
    const result = parseTeamForm(form({ name: "Team", category: "CLEANING", cityId: CITY, phone: typed }));
    expect(result).toMatchObject({ ok: true, data: { phone } });
  });

  it("explains every missing field in Arabic", () => {
    expect(parseTeamForm(form({}))).toEqual({
      ok: false,
      errors: {
        name: "الاسم من حرفين على الأقل",
        category: "اختر القسم",
        cityId: "اختر المدينة",
      },
    });
  });

  it.each([
    [{ name: "x" }, "name", "الاسم من حرفين على الأقل"],
    [{ name: "  x  " }, "name", "الاسم من حرفين على الأقل"],
    [{ name: "x".repeat(101) }, "name", "الاسم أطول من 100 حرف"],
    [{ category: "GARDENING" }, "category", "اختر القسم"],
    [{ cityId: "abha" }, "cityId", "اختر المدينة"],
    [{ phone: "0112345678" }, "phone", "اكتب رقم جوال سعودي مثل 0551234567"],
    [{ phone: "05500" }, "phone", "اكتب رقم جوال سعودي مثل 0551234567"],
  ])("refuses %j", (bad, field, message) => {
    const result = parseTeamForm(form({ name: "Team", category: "PEST_CONTROL", cityId: CITY, ...bad }));
    expect(result).toEqual({ ok: false, errors: { [field]: message } });
  });
});
