/** Turns the digits of Arabic (٠-٩) and Persian (۰-۹) keyboards into 0-9. */
export function toLatinDigits(text: string): string {
  // Both blocks start at a multiple of 16, so the low 4 bits are the digit.
  return text.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (d) =>
    String(d.charCodeAt(0) & 0xf),
  );
}
