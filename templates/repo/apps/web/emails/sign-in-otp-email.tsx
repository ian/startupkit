import { Disclaimer, EmailHeading, EmailLayout, EmailText, OtpCode } from "./components/layout";
import { renderEmail } from "./components/render";

export interface SignInOtpEmailProps {
  code: string;
}

export async function renderSignInOtpEmail({ code }: SignInOtpEmailProps) {
  return renderEmail(
    <EmailLayout
      preview={`Your code is ${code}`}
      footer={
        <Disclaimer>
          You received this because someone (hopefully you) requested a sign-in code.
          If it wasn&apos;t you, ignore this email.
        </Disclaimer>
      }
    >
      <EmailHeading>Sign in</EmailHeading>
      <EmailText>Enter this code to sign in. It expires in 10 minutes.</EmailText>
      <OtpCode code={code} />
    </EmailLayout>,
  );
}
