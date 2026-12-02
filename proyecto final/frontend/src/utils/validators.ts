export function sanitizeInput(value: string): string {
  return value.replace(/<[^>]*>?/gm, '').trim();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function isValidPhone(phone: string): boolean {
  const cleaned = phone.trim();
  const digitsOnly = cleaned.replace(/\D/g, '');
  return /^[+\d\s()-]{7,25}$/.test(cleaned) && digitsOnly.length >= 7 && digitsOnly.length <= 15;
}
