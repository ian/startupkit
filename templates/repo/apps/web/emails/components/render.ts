import { render } from "@react-email/render";
import type { ReactElement } from "react";

// Render a template once to HTML and once to plain text (auto-derived by
// react-email), the shape every sender feeds into sendEmail().
export async function renderEmail(
  element: ReactElement,
): Promise<{ html: string; text: string }> {
  const [html, text] = await Promise.all([
    render(element),
    render(element, { plainText: true }),
  ]);
  return { html, text };
}
