/**
 * Counts the number of significant figures in a numeric string.
 * Supports decimal and scientific notation (e.g., "7.23", "0.0723", "7230", "7.20e3").
 */
export function countSigFigs(raw: string): number {
  const trimmed = raw.trim().replace(',', '.');
  if (!trimmed || Number.isNaN(Number(trimmed))) return 0;

  // Strip sign and scientific exponent
  const [mantissa] = trimmed.replace(/^[+-]/, '').toLowerCase().split('e');
  if (!mantissa) return 0;

  const hasDecimal = mantissa.includes('.');
  const digitsOnly = mantissa.replace('.', '');

  // Strip leading zeros
  const withoutLeadingZeros = digitsOnly.replace(/^0+/, '');
  if (!withoutLeadingZeros) return 0; // "0" or "0.00"

  if (hasDecimal) {
    // Trailing zeros after decimal point ARE significant
    return withoutLeadingZeros.length;
  }

  // Without decimal point, trailing zeros are NOT significant
  const withoutTrailingZeros = withoutLeadingZeros.replace(/0+$/, '');
  return withoutTrailingZeros.length;
}

export interface ValidationResult {
  isValid: boolean;
  isSigFigValid: boolean;
  sigFigs: number;
  message?: string;
}

export function validateNumericCell(
  raw: string,
  expected: number,
  tolerancePct: number,
  require3SigFigs = false
): ValidationResult {
  const normalized = raw.trim().replace(',', '.');
  if (!normalized) {
    return { isValid: false, isSigFigValid: false, sigFigs: 0, message: 'Belum diisi' };
  }

  const parsed = Number(normalized);
  if (Number.isNaN(parsed)) {
    return { isValid: false, isSigFigValid: false, sigFigs: 0, message: 'Bukan angka valid' };
  }

  const sigFigs = countSigFigs(normalized);
  const isSigFigValid = !require3SigFigs || sigFigs === 3;

  const denom = Math.abs(expected) < 1e-12 ? 1 : Math.abs(expected);
  const relErrorPct = (Math.abs(parsed - expected) / denom) * 100;
  const isValueOk =
    Math.abs(expected) < 1e-12 ? Math.abs(parsed) < 0.05 : relErrorPct <= tolerancePct;

  if (!isValueOk) {
    return {
      isValid: false,
      isSigFigValid,
      sigFigs,
      message: `Nilai melenceng (${relErrorPct.toFixed(1)}% dari referensi)`,
    };
  }

  if (!isSigFigValid) {
    return {
      isValid: false,
      isSigFigValid: false,
      sigFigs,
      message: `Harus tepat 3 angka penting (terbaca ${sigFigs} AP)`,
    };
  }

  return { isValid: true, isSigFigValid: true, sigFigs };
}
