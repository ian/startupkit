import type { CSSProperties } from "react";

// Shared visual tokens for every transactional email. Changing a value here
// updates all templates and keeps them on-brand.
export const colors = {
  ink: "#525252",
  faint: "#a3a3a3",
  border: "rgba(82, 82, 82, 0.18)",
  bg: "#ffffff",
  codeBg: "#f5f5f5",
  primary: "#0f6fe2",
};

export const fontFamily = "-apple-system,Segoe UI,Roboto,sans-serif";

export const body: CSSProperties = {
  backgroundColor: colors.bg,
  fontFamily,
};

export const container: CSSProperties = {
  maxWidth: "480px",
  margin: "0 auto",
  padding: "32px 24px",
};

export const brand: CSSProperties = {
  display: "inline-block",
  fontSize: "15px",
  fontWeight: 700,
  color: colors.ink,
  textDecoration: "none",
  marginBottom: "16px",
};

export const brandRule: CSSProperties = {
  borderColor: colors.border,
  margin: "0 0 24px",
};

export const heading: CSSProperties = {
  fontSize: "20px",
  fontWeight: 600,
  color: colors.ink,
  margin: "0 0 12px",
};

export const paragraph: CSSProperties = {
  fontSize: "15px",
  lineHeight: "22px",
  color: colors.ink,
  margin: "0 0 16px",
};

export const button: CSSProperties = {
  display: "inline-block",
  backgroundColor: colors.primary,
  color: "#ffffff",
  fontSize: "14px",
  fontWeight: 600,
  padding: "10px 18px",
  borderRadius: "8px",
  textDecoration: "none",
};

export const code: CSSProperties = {
  fontSize: "28px",
  fontWeight: 700,
  letterSpacing: "8px",
  color: colors.ink,
  backgroundColor: colors.codeBg,
  padding: "12px 16px",
  borderRadius: "8px",
  textAlign: "center" as const,
  margin: "16px 0",
};

export const disclaimer: CSSProperties = {
  fontSize: "12px",
  lineHeight: "18px",
  color: colors.faint,
  margin: "0",
};

export const footerLink: CSSProperties = {
  color: colors.faint,
  textDecoration: "underline",
};
