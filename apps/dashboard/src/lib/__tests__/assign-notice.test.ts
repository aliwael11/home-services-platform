import { describe, expect, it } from "vitest";
import { errorMessage } from "../messages";
import { assignNotice } from "../orders/assign-notice";

describe("assignNotice (US-27)", () => {
  it("says nothing before the first assignment", () => {
    expect(assignNotice({})).toBeNull();
  });

  it("names the order and the team on success", () => {
    expect(assignNotice({ orderNumber: "TM-1019", assignedTo: "فريق التنظيف 1" })).toEqual({
      kind: "success",
      text: "تم إسناد الطلب TM-1019 إلى فريق التنظيف 1.",
    });
  });

  it("names the order and the reason when someone else changed it first", () => {
    const notice = assignNotice({ orderNumber: "TM-1019", error: errorMessage("ORDER_VERSION_CONFLICT") });
    expect(notice?.kind).toBe("error");
    expect(notice?.text).toContain("TM-1019");
    expect(notice?.text).toContain("غيّر شخص آخر هذا الطلب");
  });
});
