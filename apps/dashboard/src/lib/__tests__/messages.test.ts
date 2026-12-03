import { describe, expect, it } from "vitest";
import { errorMessage } from "../messages";

describe("errorMessage", () => {
  it("never reveals which of email or password was wrong", () => {
    expect(errorMessage("AUTH_INVALID_CREDENTIALS")).toBe("البريد الإلكتروني أو كلمة المرور غير صحيحة");
  });

  it("has a generic fallback for unknown codes", () => {
    expect(errorMessage("SOMETHING_NEW")).toContain("خطأ غير متوقع");
  });
});
