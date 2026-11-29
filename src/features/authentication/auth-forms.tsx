"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";

const noopSubscribe = () => () => {};
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { MailCheck, Sparkles } from "lucide-react";
import { AuthLayout } from "@/components/layout/auth-layout";
import { Alert, Button, Field, Input } from "@/components/ui";
import { useI18n } from "@/lib/localization/i18n";
import { getSupabase } from "@/lib/database/supabase-client";
import { isSupabaseConfigured } from "@/config/env";
import { attachSession, PENDING_EMAIL_KEY, startDemo } from "./auth-actions";

function DemoPanel() {
  const { t, locale } = useI18n();
  const router = useRouter();
  return (
    <div className="mt-8 rounded-[var(--radius-lg)] border border-violet/30 bg-violet/[0.05] p-5">
      <p className="flex items-center gap-2 font-semibold">
        <Sparkles className="size-4 text-violet" aria-hidden /> {t("auth.demoTitle")}
      </p>
      <p className="mt-1.5 text-[13px] leading-relaxed text-text-2">{t("auth.demoBody")}</p>
      <Button
        variant="secondary"
        className="mt-4 w-full"
        onClick={() => {
          startDemo(locale);
          router.push("/dashboard");
        }}
      >
        {t("auth.demoButton")}
      </Button>
    </div>
  );
}

function NotConfigured() {
  const { t } = useI18n();
  return (
    <>
      <Alert tone="warning" title={t("auth.notConfiguredTitle")}>
        {t("auth.notConfiguredBody")}
      </Alert>
      <DemoPanel />
      <Link href="/onboarding" className="mt-4 block text-center text-[14px] text-primary hover:underline">
        {t("onboarding.choose.fresh")}
      </Link>
    </>
  );
}

const loginSchema = z.object({ email: z.string().trim().email(), password: z.string().min(8) });
/** Mirrors the Supabase auth policy: at least 8 characters with letters and digits. */
const strongPassword = z.string().min(8).max(72).regex(/[A-Za-z]/).regex(/[0-9]/);
export const isStrongPassword = (p: string) => strongPassword.safeParse(p).success;

export function LoginForm() {
  const { t } = useI18n();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "" } });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async (v) => {
    setError(null);
    const supabase = getSupabase();
    if (!supabase) return;
    const { data, error: err } = await supabase.auth.signInWithPassword({ email: v.email, password: v.password });
    if (err || !data.session) return setError(err?.message?.toLowerCase().includes("invalid") ? t("auth.errors.invalidCredentials") : t("auth.errors.generic"));
    const { onboarded } = await attachSession(data.session);
    router.replace(onboarded ? "/dashboard" : "/onboarding");
  });

  return (
    <AuthLayout
      title={t("auth.loginTitle")}
      subtitle={t("auth.loginSubtitle")}
      footer={
        <>
          {t("auth.noAccount")}{" "}
          <Link href="/signup" className="text-primary hover:underline">
            {t("auth.signUp")}
          </Link>
        </>
      }
    >
      {!isSupabaseConfigured ? (
        <NotConfigured />
      ) : (
        <>
          <form onSubmit={submit} noValidate className="space-y-4">
            {error && <Alert tone="danger">{error}</Alert>}
            <Field label={t("auth.email")} htmlFor="l-email" error={errors.email && t("auth.errors.invalidEmail")}>
              <Input id="l-email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...form.register("email")} />
            </Field>
            <Field label={t("auth.password")} htmlFor="l-pass" error={errors.password && t("auth.errors.shortPassword")}>
              <Input id="l-pass" type="password" autoComplete="current-password" aria-invalid={!!errors.password} {...form.register("password")} />
            </Field>
            <div className="flex justify-end">
              <Link href="/reset-password" className="text-[13px] text-text-2 hover:text-text">
                {t("auth.forgot")}
              </Link>
            </div>
            <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
              {t("auth.signIn")}
            </Button>
          </form>
          <DemoPanel />
        </>
      )}
    </AuthLayout>
  );
}

const signupSchema = z
  .object({ name: z.string().trim().min(1).max(80), email: z.string().trim().email(), password: strongPassword, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"] });

export function SignupForm() {
  const { t } = useI18n();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<z.infer<typeof signupSchema>>({ resolver: zodResolver(signupSchema), defaultValues: { name: "", email: "", password: "", confirm: "" } });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async (v) => {
    setError(null);
    const supabase = getSupabase();
    if (!supabase) return;
    const { data, error: err } = await supabase.auth.signUp({
      email: v.email,
      password: v.password,
      options: { data: { preferred_name: v.name }, emailRedirectTo: `${window.location.origin}/login` },
    });
    if (err) return setError(t("auth.errors.generic"));
    // Supabase returns a user without identities when the email is already registered
    // (no email is sent, to avoid revealing accounts). Point the person to sign-in instead.
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return setError(t("auth.errors.alreadyRegistered"));
    }
    if (data.session) {
      await attachSession(data.session);
      router.replace("/onboarding");
      return;
    }
    try {
      sessionStorage.setItem(PENDING_EMAIL_KEY, v.email);
    } catch {
      /* ignore */
    }
    router.push("/verify-email");
  });

  return (
    <AuthLayout
      title={t("auth.signupTitle")}
      subtitle={t("auth.signupSubtitle")}
      footer={
        <>
          {t("auth.haveAccount")}{" "}
          <Link href="/login" className="text-primary hover:underline">
            {t("auth.signIn")}
          </Link>
        </>
      }
    >
      {!isSupabaseConfigured ? (
        <NotConfigured />
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          {error && <Alert tone="danger">{error}</Alert>}
          <Field label={t("auth.name")} htmlFor="s-name" error={errors.name && t("auth.errors.nameRequired")}>
            <Input id="s-name" autoComplete="given-name" aria-invalid={!!errors.name} {...form.register("name")} />
          </Field>
          <Field label={t("auth.email")} htmlFor="s-email" error={errors.email && t("auth.errors.invalidEmail")}>
            <Input id="s-email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...form.register("email")} />
          </Field>
          <Field label={t("auth.password")} htmlFor="s-pass" hint={t("auth.passwordHint")} error={errors.password && t("auth.errors.shortPassword")}>
            <Input id="s-pass" type="password" autoComplete="new-password" aria-invalid={!!errors.password} {...form.register("password")} />
          </Field>
          <Field label={t("auth.confirmPassword")} htmlFor="s-confirm" error={errors.confirm && t("auth.errors.mismatch")}>
            <Input id="s-confirm" type="password" autoComplete="new-password" aria-invalid={!!errors.confirm} {...form.register("confirm")} />
          </Field>
          <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
            {t("auth.signUp")}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}

export function ResetPasswordForm() {
  const { t } = useI18n();
  const router = useRouter();
  const urlMode = useSyncExternalStore(noopSubscribe, () => new URLSearchParams(window.location.search).get("mode"), () => null);
  const [recovery, setRecovery] = useState(false);
  const mode: "request" | "update" = recovery || urlMode === "update" ? "update" : "request";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<"idle" | "busy" | "sent" | "updated" | "error">("idle");

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const request = async () => {
    const supabase = getSupabase();
    if (!supabase || !z.string().email().safeParse(email.trim()).success) return setStatus("error");
    setStatus("busy");
    await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password?mode=update` });
    setStatus("sent");
  };

  const update = async () => {
    const supabase = getSupabase();
    if (!supabase || !isStrongPassword(password)) return setStatus("error");
    setStatus("busy");
    const { error } = await supabase.auth.updateUser({ password });
    if (error) return setStatus("error");
    setStatus("updated");
    setTimeout(() => router.replace("/dashboard"), 1200);
  };

  return (
    <AuthLayout title={t("auth.resetTitle")} subtitle={mode === "request" ? t("auth.resetSubtitle") : undefined} footer={<Link href="/login" className="text-primary hover:underline">{t("auth.signIn")}</Link>}>
      {!isSupabaseConfigured ? (
        <NotConfigured />
      ) : mode === "request" ? (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void request();
          }}
        >
          {status === "sent" && <Alert tone="success">{t("auth.resetSent")}</Alert>}
          <Field label={t("auth.email")} htmlFor="r-email" error={status === "error" ? t("auth.errors.invalidEmail") : undefined}>
            <Input id="r-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Button type="submit" size="lg" className="w-full" loading={status === "busy"}>
            {t("auth.sendReset")}
          </Button>
        </form>
      ) : (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void update();
          }}
        >
          {status === "updated" && <Alert tone="success">{t("auth.passwordUpdated")}</Alert>}
          <Field label={t("auth.newPassword")} htmlFor="r-pass" hint={t("auth.passwordHint")} error={status === "error" ? t("auth.errors.shortPassword") : undefined}>
            <Input id="r-pass" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          <Button type="submit" size="lg" className="w-full" loading={status === "busy"}>
            {t("auth.updatePassword")}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}

export function VerifyEmail() {
  const { t } = useI18n();
  const email = useSyncExternalStore(noopSubscribe, readPendingEmail, () => "");
  const [sent, setSent] = useState(false);
  return (
    <AuthLayout title={t("auth.verifyTitle")} footer={<Link href="/login" className="text-primary hover:underline">{t("auth.signIn")}</Link>}>
      <div className="rounded-[var(--radius-lg)] border border-line bg-surface p-6 text-center">
        <MailCheck className="mx-auto size-10 text-primary" aria-hidden />
        <p className="mt-4 text-[15px] leading-relaxed text-text-2">{t("auth.verifyBody")}</p>
        {email && <p className="mt-2 font-mono text-[13px] text-text">{email}</p>}
        {isSupabaseConfigured && email && (
          <Button
            variant="secondary"
            className="mt-5"
            disabled={sent}
            onClick={async () => {
              await getSupabase()?.auth.resend({ type: "signup", email });
              setSent(true);
            }}
          >
            {sent ? t("common.done") : t("auth.verifyResend")}
          </Button>
        )}
      </div>
    </AuthLayout>
  );
}

function readPendingEmail(): string {
  try {
    return sessionStorage.getItem(PENDING_EMAIL_KEY) ?? "";
  } catch {
    return "";
  }
}
