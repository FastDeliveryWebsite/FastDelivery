/**
 * Normalize Indian mobile numbers to a clean 10-digit string so
 * orders and user records never mismatch across +91 / 0 / spaces.
 */
export function normalizePhone(raw: string | null | undefined): {
  valid: boolean;
  normalized: string;
} {
  const digits = String(raw || "").replace(/\D/g, "");
  let clean = digits;

  if (clean.length === 12 && clean.startsWith("91")) {
    clean = clean.slice(2);
  } else if (clean.length === 11 && clean.startsWith("0")) {
    clean = clean.slice(1);
  }

  const valid = /^\d{10}$/.test(clean);
  return { valid, normalized: clean };
}
