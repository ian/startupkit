// App origin used by better-auth and for building absolute links.
// Overridable via env (dev points at localhost); defaults to production.
export const BETTER_AUTH_URL =
  process.env.BETTER_AUTH_URL ?? "https://yourdomain.com";
