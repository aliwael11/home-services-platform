/** Saudi mobile numbers: local 05XXXXXXXX or E.164 +9665XXXXXXXX. */
export const SAUDI_MOBILE_PATTERN = /^(\+9665|05)[0-9]{8}$/;

/** Converts an accepted Saudi mobile number to E.164 (+9665XXXXXXXX), the stored format. */
export function toE164(phone: string): string {
  if (!SAUDI_MOBILE_PATTERN.test(phone)) {
    throw new Error('Not a Saudi mobile number');
  }
  return phone.startsWith('+') ? phone : `+966${phone.slice(1)}`;
}

/** Hides the middle digits for logs: +966551234567 -> +96655*****67 (NFR: phone numbers masked). */
export function maskPhone(phone: string): string {
  if (phone.length < 8) return '*'.repeat(phone.length);
  return phone.slice(0, 6) + '*'.repeat(phone.length - 8) + phone.slice(-2);
}
