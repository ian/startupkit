// Locales the app ships translations for. Keep in sync with
// i18n/messages/<locale>.json. Trim to just "en" if you don't need i18n.
export const LOCALES = ["en"] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";

// Cookie that persists a member's chosen locale.
export const LOCALE_COOKIE = "locale";

export function isLocale(value: string | undefined | null): value is Locale {
  return value != null && (LOCALES as readonly string[]).includes(value);
}
