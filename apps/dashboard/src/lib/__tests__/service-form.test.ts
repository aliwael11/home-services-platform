import { describe, expect, it } from "vitest";
import { parseOptionForm, parseServiceForm, priceInputValue } from "../services/form";

const form = (fields: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
};

const service = {
  category: "CLEANING",
  slug: " Water-Tank-Cleaning ",
  nameAr: " تنظيف الخزانات ",
  nameEn: "Water tank cleaning",
  descriptionAr: "تنظيف وتعقيم",
  descriptionEn: "Clean and sanitise",
  icon: "",
};

describe("parseServiceForm (US-17)", () => {
  it("trims, lower-cases the slug and turns a blank icon into none", () => {
    expect(parseServiceForm(form(service))).toEqual({
      ok: true,
      data: {
        category: "CLEANING",
        slug: "water-tank-cleaning",
        name: { ar: "تنظيف الخزانات", en: "Water tank cleaning" },
        description: { ar: "تنظيف وتعقيم", en: "Clean and sanitise" },
        icon: null,
      },
    });
    const withIcon = parseServiceForm(form({ ...service, icon: "water_drop" }));
    expect(withIcon.ok && withIcon.data.icon).toBe("water_drop");
  });

  it.each([
    [{ category: "" }, "category", "اختر القسم"],
    [{ slug: "" }, "slug", "اكتب المعرّف"],
    [{ slug: "tanks cleaning" }, "slug", "حروف إنجليزية صغيرة وأرقام وشرطات فقط، مثل water-tank-cleaning"],
    [{ slug: "tanks-" }, "slug", "حروف إنجليزية صغيرة وأرقام وشرطات فقط، مثل water-tank-cleaning"],
    [{ nameAr: "خ" }, "nameAr", "الاسم من حرفين على الأقل"],
    [{ nameEn: "x".repeat(101) }, "nameEn", "الاسم أطول من 100 حرف"],
    [{ descriptionEn: "  " }, "descriptionEn", "اكتب الوصف"],
    [{ icon: "Water Drop" }, "icon", "اسم أيقونة من Material Symbols، مثل water_drop"],
  ])("%j → error on %s", (patch, field, message) => {
    const res = parseServiceForm(form({ ...service, ...patch }));
    expect(res.ok).toBe(false);
    expect(!res.ok && res.errors[field as keyof typeof res.errors]).toBe(message);
  });
});

describe("parseOptionForm", () => {
  const option = { labelAr: "خزان أرضي", labelEn: "Ground tank", price: "150.5" };

  it("reads a fixed price in SAR as halalas", () => {
    expect(parseOptionForm(form(option))).toEqual({
      ok: true,
      data: { label: { ar: "خزان أرضي", en: "Ground tank" }, priceAmount: 15050 },
    });
    const arabic = parseOptionForm(form({ ...option, price: "٣٠٠" }));
    expect(arabic.ok && arabic.data.priceAmount).toBe(30000);
  });

  it('"after inspection" ignores the price field (BR-07)', () => {
    expect(parseOptionForm(form({ ...option, price: "abc", inspection: "on" }))).toMatchObject({
      ok: true,
      data: { priceAmount: null },
    });
  });

  it("needs a price unless after inspection, and a valid one", () => {
    const empty = parseOptionForm(form({ ...option, price: "" }));
    expect(!empty.ok && empty.errors.price).toBe("اكتب السعر، أو اختر «بعد المعاينة»");
    const bad = parseOptionForm(form({ ...option, price: "-3" }));
    expect(!bad.ok && bad.errors.price).toBe("اكتب السعر بالريال، مثل 150 أو 150.50 (حتى 100,000)");
  });

  it("reports label and price errors together", () => {
    const res = parseOptionForm(form({ labelAr: "", labelEn: "Ok", price: "" }));
    expect(!res.ok && Object.keys(res.errors).sort()).toEqual(["labelAr", "price"]);
  });

  it("reads prefixed fields (the first option of a new service)", () => {
    const res = parseOptionForm(
      form({ "option.labelAr": "خيار", "option.labelEn": "Option", "option.price": "99" }),
      "option.",
    );
    expect(res.ok && res.data.priceAmount).toBe(9900);
  });

  it("priceInputValue turns halalas back into what the admin types", () => {
    expect(priceInputValue(15050)).toBe("150.5");
    expect(priceInputValue(30000)).toBe("300");
    expect(priceInputValue(null)).toBe("");
  });
});
