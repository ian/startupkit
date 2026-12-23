import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Text,
} from "@react-email/components";
import * as theme from "./theme";

interface EmailLayoutProps {
  preview: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

// The shared shell every email renders inside.
export function EmailLayout({ preview, footer, children }: EmailLayoutProps) {
  return (
    <Html lang="en">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={theme.body}>
        <Container style={theme.container}>
          {children}
          {footer ? (
            <>
              <Hr style={{ borderColor: theme.colors.border, margin: "28px 0 16px" }} />
              {footer}
            </>
          ) : null}
        </Container>
      </Body>
    </Html>
  );
}

export function EmailHeading({ children }: { children: React.ReactNode }) {
  return <Heading style={theme.heading}>{children}</Heading>;
}

export function EmailText({ children }: { children: React.ReactNode }) {
  return <Text style={theme.paragraph}>{children}</Text>;
}

export function CtaButton({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Button href={href} style={theme.button}>
      {children}
    </Button>
  );
}

// Big monospaced one-time code used by sign-in and email-change emails.
export function OtpCode({ code }: { code: string }) {
  return <Text style={theme.code}>{code}</Text>;
}

// Footer for security/transactional mail (no unsubscribe — these aren't
// marketing and can't be opted out of).
export function Disclaimer({ children }: { children: React.ReactNode }) {
  return <Text style={theme.disclaimer}>{children}</Text>;
}
