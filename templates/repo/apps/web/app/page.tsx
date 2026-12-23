import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import {
  IconArrowRight,
  IconBolt,
  IconBrandGithub,
  IconBrandX,
  IconCreditCard,
  IconMail,
  IconPalette,
  IconShieldCheck,
  IconTerminal2,
} from "@tabler/icons-react";
import { getSession } from "@/lib/session";
import { SITE } from "@/lib/site";
import { Button } from "@/components/ui/button";

const STACK = ["Next.js 16", "Cloudflare Workers", "better-auth", "D1", "Stripe", "React Email", "Tailwind 4"];

export default async function HomePage() {
  const t = await getTranslations("home");
  const session = await getSession();
  const github = SITE.socials.github;
  const x = SITE.socials.x;

  const features: Array<{ key: "auth" | "billing" | "email" | "edge" | "ui" | "dx"; icon: ReactNode }> = [
    { key: "auth", icon: <IconShieldCheck /> },
    { key: "billing", icon: <IconCreditCard /> },
    { key: "email", icon: <IconMail /> },
    { key: "edge", icon: <IconBolt /> },
    { key: "ui", icon: <IconPalette /> },
    { key: "dx", icon: <IconTerminal2 /> },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      {/* Nav */}
      <header className="sticky top-0 z-20 border-b border-border/60 bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
            <Image src="/favicon.svg" alt="" width={24} height={24} unoptimized className="size-6" />
            {SITE.name}
          </Link>
          <nav className="flex items-center gap-1">
            {github ? (
              <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
                <a href={github} target="_blank" rel="noreferrer">
                  <IconBrandGithub />
                  GitHub
                </a>
              </Button>
            ) : null}
            <Button asChild size="sm">
              <Link href={session ? "/dashboard" : "/signin"}>{session ? t("dashboard") : t("signIn")}</Link>
            </Button>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative isolate overflow-hidden">
          <div
            aria-hidden
            className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,var(--color-border)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-border)_1px,transparent_1px)] bg-[size:48px_48px] opacity-40 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,#000_40%,transparent_100%)]"
          />
          <div
            aria-hidden
            className="absolute left-1/2 top-[-16rem] -z-10 h-[30rem] w-[48rem] -translate-x-1/2 rounded-full opacity-15 blur-3xl"
            style={{ backgroundColor: SITE.brandColor }}
          />
          <div className="mx-auto flex w-full max-w-3xl flex-col items-center px-6 pb-20 pt-24 text-center sm:pb-28 sm:pt-32">
            <span className="mb-6 inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground shadow-sm">
              <span className="size-1.5 rounded-full" style={{ backgroundColor: SITE.brandColor }} />
              {t("eyebrow")}
            </span>
            <h1 className="text-balance text-4xl font-semibold tracking-tight sm:text-6xl">
              {t("title")}
              {t("titleAccent") ? <span className="text-muted-foreground"> {t("titleAccent")}</span> : null}
            </h1>
            <p className="mt-5 max-w-xl text-pretty text-lg text-muted-foreground">{t("subtitle")}</p>
            <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link href={session ? "/dashboard" : "/signin"}>
                  {t("cta")}
                  <IconArrowRight />
                </Link>
              </Button>
              {github ? (
                <Button asChild size="lg" variant="outline">
                  <a href={github} target="_blank" rel="noreferrer">
                    <IconBrandGithub />
                    {t("secondaryCta")}
                  </a>
                </Button>
              ) : null}
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="border-t bg-muted/30">
          <div className="mx-auto w-full max-w-6xl px-6 py-20 sm:py-24">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-balance text-2xl font-semibold tracking-tight sm:text-3xl">{t("featuresTitle")}</h2>
              <p className="mt-3 text-pretty text-muted-foreground">{t("featuresSubtitle")}</p>
            </div>
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {features.map(({ key, icon }) => (
                <div key={key} className="rounded-xl border bg-card p-6">
                  <div className="mb-4 inline-flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary [&_svg]:size-5">
                    {icon}
                  </div>
                  <h3 className="font-semibold">{t(`features.${key}.title`)}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{t(`features.${key}.body`)}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Stack */}
        <section className="border-t">
          <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-4 px-6 py-12 text-center">
            <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{t("stackTitle")}</span>
            <ul className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm font-medium text-muted-foreground">
              {STACK.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 text-sm text-muted-foreground sm:flex-row">
          <p>
            © {new Date().getFullYear()} {SITE.name}. {t("footerRights")}
          </p>
          <div className="flex items-center gap-4">
            {github ? (
              <a href={github} target="_blank" rel="noreferrer" aria-label="GitHub" className="hover:text-foreground">
                <IconBrandGithub className="size-5" />
              </a>
            ) : null}
            {x ? (
              <a
                href={`https://x.com/${x.replace(/^@/, "")}`}
                target="_blank"
                rel="noreferrer"
                aria-label="X"
                className="hover:text-foreground"
              >
                <IconBrandX className="size-5" />
              </a>
            ) : null}
            <Link href="/signin" className="hover:text-foreground">
              {t("signIn")}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
