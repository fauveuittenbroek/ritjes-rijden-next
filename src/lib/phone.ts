const NL_MOBILE = /^6\d{8}$/;

export function normalizeNlMobile(value: string | null | undefined): string | null {
  if (!value) return null;
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("0031")) digits = digits.slice(4);
  else if (digits.startsWith("31")) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = digits.slice(1);
  if (!NL_MOBILE.test(digits)) return null;
  return `+31${digits}`;
}

export function formatNlPhone(value: string | null | undefined): string {
  if (!value) return "";
  const normalized = normalizeNlMobile(value);
  if (!normalized) return value.trim();
  const digits = normalized.slice(3);
  return `0${digits[0]} ${digits.slice(1, 3)} ${digits.slice(3, 5)} ${digits.slice(5, 7)} ${digits.slice(7, 9)}`;
}

export function nationalMobileInput(value: string | null | undefined): string {
  const normalized = normalizeNlMobile(value);
  if (!normalized) return "";
  const digits = normalized.slice(3);
  return `${digits[0]} ${digits.slice(1, 3)} ${digits.slice(3, 5)} ${digits.slice(5, 7)} ${digits.slice(7, 9)}`;
}
