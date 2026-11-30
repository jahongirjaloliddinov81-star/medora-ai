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
import { signupErrorKey } from "./auth-errors";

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
  const linkError = useSyncExternalStore(noopSubscribe, () => /error_code=otp_expired|error=access_denied/.test(window.location.hash), () => false);
  const [error, setError] = useState<string | null>(null);
  const form = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "" } });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async (v) => {
    setError(null);
    const supabase = getSupabase();
    if (!supabase) return;
    const { data, error: err } = await supabase.auth.signInWithPassword({ email: v.email, password: v.password });
    if (err || !data.session) return setError(err?.message?.toLowerCase().includes("invalid") ? t("auth.errors.invalidCredentials") : t("auth.errors.generic"));
    const { loaded, onboarded } = await attachSession(data.session);
    // If loading failed, the app shell shows a retry screen; never send an existing account to onboarding.
    router.replace(onboarded || !loaded ? "/dashboard" : "/onboarding");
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
            {linkError && <Alert tone="warning">{t("auth.linkExpired")}</Alert>}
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
    if (err) return setError(t(signupErrorKey(err)));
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
  const router = useRouter();
  const pendingEmail = useSyncExternalStore(noopSubscribe, readPendingEmail, () => "");
  const [emailInput, setEmailInput] = useState("");
  const email = pendingEmail || emailInput.trim();
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<"idle" | "verifying" | "error" | "expired" | "done">("idle");
  const [cooldown, setCooldown] = useState(0);
  const [resendState, setResendState] = useState<"idle" | "sent" | "limited">("idle");

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(id);
  }, [cooldown]);

  const verify = async (token: string) => {
    const supabase = getSupabase();
    if (!supabase || !/^\d{6}$/.test(token) || !email) return setStatus("error");
    setStatus("verifying");
    // A 6-digit code avoids links being "used up" by email security scanners (e.g. Gmail).
    const { data, error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
    if (error || !data.session) return setStatus("error");
    setStatus("done");
    try {
      sessionStorage.removeItem(PENDING_EMAIL_KEY);
    } catch {
      /* ignore */
    }
    const { loaded, onboarded } = await attachSession(data.session);
    router.replace(onboarded || !loaded ? "/dashboard" : "/onboarding");
  };

  const resend = async () => {
    const supabase = getSupabase();
    if (!supabase || !email || cooldown > 0) return;
    const { error } = await supabase.auth.resend({ type: "signup", email });
    setResendState(error ? "limited" : "sent");
    setCooldown(60);
  };

  return (
    <AuthLayout title={t("auth.verifyTitle")} subtitle={t("auth.codeSubtitle")} footer={<Link href="/login" className="text-primary hover:underline">{t("auth.signIn")}</Link>}>
      {!isSupabaseConfigured ? (
        <NotConfigured />
      ) : (
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            void verify(code);
          }}
        >
          <div className="flex items-center gap-3 rounded-xl border border-line bg-surface p-4">
            <MailCheck className="size-6 shrink-0 text-primary" aria-hidden />
            <div className="min-w-0 text-[13px] leading-relaxed text-text-2">
              {pendingEmail ? t("auth.codeSentTo") : t("auth.codeEnterEmail")}
              {pendingEmail && <span className="block truncate font-mono text-text">{pendingEmail}</span>}
            </div>
          </div>
          {!pendingEmail && (
            <Field label={t("auth.email")} htmlFor="v-email">
              <Input id="v-email" type="email" autoComplete="email" value={emailInput} onChange={(e) => setEmailInput(e.target.value)} />
            </Field>
          )}
          <Field label={t("auth.code")} htmlFor="v-code" hint={t("auth.codeHint")} error={status === "error" ? t("auth.codeInvalid") : status === "expired" ? t("auth.codeExpired") : undefined}>
            <Input
              id="v-code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(e) => {
                const v = e.target.value.replace(/\D/g, "").slice(0, 6);
                setCode(v);
                if (status === "error" || status === "expired") setStatus("idle");
                if (v.length === 6) void verify(v);
              }}
              placeholder="000000"
              className="h-14 text-center font-mono text-[24px] tracking-[0.5em]"
            />
          </Field>
          <Button type="submit" size="lg" className="w-full" loading={status === "verifying" || status === "done"} disabled={code.length !== 6}>
            {t("auth.verifyCode")}
          </Button>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
            <span className="text-text-3">{t("auth.codeSpam")}</span>
            <Button variant="ghost" size="sm" disabled={!email || cooldown > 0} onClick={() => void resend()}>
              {cooldown > 0 ? t("auth.resendIn", { s: cooldown }) : t("auth.verifyResend")}
            </Button>
          </div>
          {resendState === "sent" && <Alert tone="success">{t("auth.codeResent")}</Alert>}
          {resendState === "limited" && <Alert tone="warning">{t("auth.codeRateLimited")}</Alert>}
        </form>
      )}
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
