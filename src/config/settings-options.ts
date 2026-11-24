/** Choices offered in Dashboard → Settings. Server-side validation uses the same lists. */

export const CURRENCIES = [
  { code: "GBP", label: "GBP · British pound (£)" },
  { code: "USD", label: "USD · US dollar ($)" },
  { code: "EUR", label: "EUR · Euro (€)" },
  { code: "AED", label: "AED · UAE dirham" },
  { code: "SAR", label: "SAR · Saudi riyal" },
  { code: "QAR", label: "QAR · Qatari riyal" },
  { code: "KWD", label: "KWD · Kuwaiti dinar" },
  { code: "PKR", label: "PKR · Pakistani rupee" },
  { code: "INR", label: "INR · Indian rupee (₹)" },
  { code: "CAD", label: "CAD · Canadian dollar" },
  { code: "AUD", label: "AUD · Australian dollar" },
  { code: "NZD", label: "NZD · New Zealand dollar" },
  { code: "ZAR", label: "ZAR · South African rand" },
  { code: "CHF", label: "CHF · Swiss franc" },
  { code: "SEK", label: "SEK · Swedish krona" },
  { code: "NOK", label: "NOK · Norwegian krone" },
  { code: "DKK", label: "DKK · Danish krone" },
  { code: "SGD", label: "SGD · Singapore dollar" },
  { code: "HKD", label: "HKD · Hong Kong dollar" },
  { code: "JPY", label: "JPY · Japanese yen (¥)" },
  { code: "TRY", label: "TRY · Turkish lira" },
] as const;

export const LOCALES = [
  { code: "en-GB", label: "English (United Kingdom)" },
  { code: "en-US", label: "English (United States)" },
  { code: "en-AU", label: "English (Australia)" },
  { code: "en-CA", label: "English (Canada)" },
  { code: "en-IN", label: "English (India)" },
  { code: "en-ZA", label: "English (South Africa)" },
  { code: "en-AE", label: "English (UAE)" },
  { code: "de-DE", label: "Deutsch (Deutschland)" },
  { code: "fr-FR", label: "Français (France)" },
  { code: "es-ES", label: "Español (España)" },
  { code: "it-IT", label: "Italiano (Italia)" },
  { code: "nl-NL", label: "Nederlands (Nederland)" },
] as const;

export const MAX_HOURS_ROWS = 10;
