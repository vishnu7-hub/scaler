export function hasSensitiveInfo(text){return /\b(?:otp|one[ -]?time password|upi pin|pin number|cvv|password)\b/i.test(text)||/\b\d{3,8}\b/.test(text)&&/(otp|pin|cvv|password)/i.test(text)}
export const safetyReply="For your safety, please do not share OTPs, PINs, passwords, or CVVs. JANASETU does not need them. Contact your bank using its official customer-care channel if you are unsure.";
