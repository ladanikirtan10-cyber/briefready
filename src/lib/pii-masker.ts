export interface PiiMaskResult {
  maskedText: string;
  maskedCount: number;
}

const EMAIL_REGEX = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g;
const PHONE_REGEX = /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4,5}\b/g;

/**
 * Masks email addresses and phone numbers before sending request text to external AI APIs.
 */
export function maskSensitivePii(input: string): PiiMaskResult {
  let maskedCount = 0;
  let maskedText = input.replace(EMAIL_REGEX, () => {
    maskedCount += 1;
    return "[EMAIL_REDACTED]";
  });

  maskedText = maskedText.replace(PHONE_REGEX, (match) => {
    const digitsOnly = match.replace(/\D/g, "");
    // Avoid masking short numbers like budgets ("15k", "2027") or dates
    if (digitsOnly.length < 7 || digitsOnly.length > 15) {
      return match;
    }
    maskedCount += 1;
    return "[PHONE_REDACTED]";
  });

  return { maskedText, maskedCount };
}
