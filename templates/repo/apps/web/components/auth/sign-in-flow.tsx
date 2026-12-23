"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { OtpInput } from "./otp-input";

type Step = "email" | "code";

export function SignInFlow() {
  const t = useTranslations("auth");
  const router = useRouter();
  const params = useSearchParams();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState(params.get("email") ?? "");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault();
    if (!email.trim() || loading) return;
    setLoading(true);
    setError(null);
    const { error } = await authClient.emailOtp.sendVerificationOtp({
      email: email.trim(),
      type: "sign-in",
    });
    setLoading(false);
    if (error) {
      setError(error.message ?? "Something went wrong");
      return;
    }
    setStep("code");
  }

  async function verify(e?: React.FormEvent) {
    e?.preventDefault();
    if (code.length !== 6 || loading) return;
    setLoading(true);
    setError(null);
    const { error } = await authClient.signIn.emailOtp({ email: email.trim(), otp: code });
    setLoading(false);
    if (error) {
      setError(t("invalidCode"));
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="w-full max-w-sm">
      {step === "email" ? (
        <form onSubmit={sendCode} className="flex flex-col gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{t("signInTitle")}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{t("signInSubtitle")}</p>
          </div>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium">{t("emailLabel")}</span>
            <input
              type="email"
              required
              autoComplete="email"
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-9 rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
            />
          </label>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <Button type="submit" disabled={loading || !email.trim()} size="lg">
            {loading ? <Spinner /> : null}
            {t("sendCode")}
          </Button>
        </form>
      ) : (
        <form onSubmit={verify} className="flex flex-col gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{t("codeTitle")}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("codeSubtitle", { email })}
            </p>
          </div>
          <OtpInput value={code} onChange={setCode} disabled={loading} hasError={Boolean(error)} />
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <Button type="submit" disabled={loading || code.length !== 6} size="lg">
            {loading ? <Spinner /> : null}
            {t("verify")}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setStep("email");
              setCode("");
              setError(null);
            }}
          >
            ← {t("emailLabel")}
          </Button>
        </form>
      )}
    </div>
  );
}
