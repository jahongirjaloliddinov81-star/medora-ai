"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Baby, Check, Pencil, Phone, Plus, ShieldCheck, Trash2, UserPlus, X } from "lucide-react";
import type { Allergy, FamilyProfile, Relationship, Sex } from "@/types/health";
import { useI18n } from "@/lib/localization/i18n";
import { getStore, useSnapshot } from "@/lib/database/client";
import { Alert, Badge, Button, Card, Checkbox, Field, IconButton, Input, Modal, PageHeader, Segmented, Select, Textarea, useToast } from "@/components/ui";
import { ProfileAvatar } from "@/components/navigation/profile-avatar";
import { ageFromBirthDate, ageInMonths, toISODate } from "@/lib/utils/date";
import { createId } from "@/lib/utils/id";
import { COLLECTIONS } from "@/lib/database/types";
import { cn } from "@/lib/utils/cn";

const COLORS = ["#53D8E8", "#8A83FF", "#39C99B", "#FFBF69", "#FF8FA3", "#7FB2FF"];
const RELATIONSHIPS: Relationship[] = ["self", "child", "parent", "grandparent", "partner", "other"];

const schema = z.object({
  name: z.string().trim().min(1).max(80),
  relationship: z.enum(["self", "child", "parent", "grandparent", "partner", "other"]),
  birthDate: z
    .string()
    .optional()
    .refine((v) => !v || (!Number.isNaN(Date.parse(v)) && new Date(v) <= new Date()), "birth"),
  sex: z.enum(["female", "male", "unspecified"]),
  pregnant: z.boolean(),
  heightCm: z.string().optional().refine((v) => !v || (Number(v) >= 20 && Number(v) <= 260)),
  weightKg: z.string().optional().refine((v) => !v || (Number(v) >= 0.5 && Number(v) <= 400)),
  conditions: z.string().max(1000),
  history: z.string().max(4000).optional(),
  avatarColor: z.string(),
});
type Values = z.infer<typeof schema>;

function ProfileForm({ profile, hasSelf, onSubmit, onCancel }: { profile?: FamilyProfile; hasSelf: boolean; onSubmit: (v: Values) => void; onCancel: () => void }) {
  const { t } = useI18n();
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: profile?.name ?? "",
      relationship: profile?.relationship ?? "child",
      birthDate: profile?.birthDate ?? "",
      sex: profile?.sex ?? "unspecified",
      pregnant: profile?.pregnant ?? false,
      heightCm: profile?.heightCm ? String(profile.heightCm) : "",
      weightKg: profile?.weightKg ? String(profile.weightKg) : "",
      conditions: profile?.conditions.join(", ") ?? "",
      history: profile?.history ?? "",
      avatarColor: profile?.avatarColor ?? COLORS[1]!,
    },
  });
  const { errors } = form.formState;
  const rel = form.watch("relationship");
  const sex = form.watch("sex");
  const color = form.watch("avatarColor");
  const relOptions = RELATIONSHIPS.filter((r) => r !== "self" || profile?.relationship === "self" || !hasSelf);
  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-5">
      <Field label={t("family.name")} htmlFor="f-name" error={errors.name && t("family.validation.name")}>
        <Input id="f-name" aria-invalid={!!errors.name} {...form.register("name")} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("family.relationship")} htmlFor="f-rel">
          <Select id="f-rel" disabled={profile?.relationship === "self"} {...form.register("relationship")}>
            {relOptions.map((r) => (
              <option key={r} value={r}>
                {t(`family.relationships.${r}`)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t("family.birthDate")} htmlFor="f-birth" optional optionalLabel={t("common.optional")} error={errors.birthDate && t("family.validation.birth")}>
          <Input id="f-birth" type="date" max={toISODate(new Date())} {...form.register("birthDate")} />
        </Field>
      </div>
      <Field label={t("family.sex")}>
        <Segmented<Sex> label={t("family.sex")} value={sex} onChange={(v) => form.setValue("sex", v)} options={(["female", "male", "unspecified"] as const).map((s) => ({ value: s, label: t(`family.sexes.${s}`) }))} />
      </Field>
      {sex === "female" && rel !== "child" && <Checkbox checked={form.watch("pregnant")} onChange={(v) => form.setValue("pregnant", v)} label={t("family.pregnant")} />}
      <div className="grid grid-cols-2 gap-4">
        <Field label={t("family.height")} htmlFor="f-h" optional optionalLabel={t("common.optional")}>
          <Input id="f-h" inputMode="decimal" {...form.register("heightCm")} />
        </Field>
        <Field label={t("family.weight")} htmlFor="f-w" optional optionalLabel={t("common.optional")}>
          <Input id="f-w" inputMode="decimal" {...form.register("weightKg")} />
        </Field>
      </div>
      <Field label={t("family.conditions")} htmlFor="f-cond" hint={t("family.conditionsHint")} optional optionalLabel={t("common.optional")}>
        <Input id="f-cond" {...form.register("conditions")} />
      </Field>
      <Field label={t("family.history")} htmlFor="f-hist" optional optionalLabel={t("common.optional")}>
        <Textarea id="f-hist" className="min-h-[72px]" {...form.register("history")} />
      </Field>
      <Field label={t("family.color")}>
        <div className="flex gap-2" role="radiogroup" aria-label={t("family.color")}>
          {COLORS.map((c) => (
            <button key={c} type="button" role="radio" aria-checked={color === c} aria-label={c} onClick={() => form.setValue("avatarColor", c)} className={cn("flex size-8 items-center justify-center rounded-full ring-offset-2 ring-offset-surface", color === c && "ring-2 ring-white/70")} style={{ background: c }}>
              {color === c && <Check className="size-4 text-bg" aria-hidden />}
            </button>
          ))}
        </div>
      </Field>
      {rel === "child" && <Alert>{t("family.childNote")}</Alert>}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>
          {t("common.cancel")}
        </Button>
        <Button type="submit">{t("common.save")}</Button>
      </div>
    </form>
  );
}

function AllergyEditor({ profileId, allergies }: { profileId: string; allergies: Allergy[] }) {
  const { t } = useI18n();
  const [substance, setSubstance] = useState("");
  const [reaction, setReaction] = useState("");
  const [severity, setSeverity] = useState<Allergy["severity"]>("unknown");
  const add = () => {
    if (!substance.trim()) return;
    getStore().upsert("allergies", { id: createId(), profileId, substance: substance.trim(), reaction: reaction.trim() || undefined, severity });
    setSubstance("");
    setReaction("");
    setSeverity("unknown");
  };
  return (
    <div className="space-y-3">
      <ul className="flex flex-wrap gap-2">
        {allergies.map((a) => (
          <li key={a.id} className="inline-flex items-center gap-1.5 rounded-full border border-emergency/30 bg-emergency/[0.07] py-1 pr-1.5 pl-3 text-[13px] text-[#ff8593]">
            {a.substance}
            {a.reaction && <span className="text-text-3">· {a.reaction}</span>}
            <button type="button" aria-label={`${t("common.remove")} ${a.substance}`} onClick={() => getStore().remove("allergies", a.id)} className="rounded-full p-0.5 hover:text-text">
              <X className="size-3.5" />
            </button>
          </li>
        ))}
      </ul>
      <div className="grid gap-2 sm:grid-cols-[1fr_1fr_140px_auto]">
        <Input aria-label={t("family.allergySubstance")} placeholder={t("family.allergySubstance")} value={substance} onChange={(e) => setSubstance(e.target.value)} />
        <Input aria-label={t("family.allergyReaction")} placeholder={t("family.allergyReaction")} value={reaction} onChange={(e) => setReaction(e.target.value)} />
        <Select aria-label={t("family.allergySeverity")} value={severity} onChange={(e) => setSeverity(e.target.value as Allergy["severity"])}>
          {(["mild", "moderate", "severe", "unknown"] as const).map((s) => (
            <option key={s} value={s}>
              {t(`family.severities.${s}`)}
            </option>
          ))}
        </Select>
        <Button variant="secondary" onClick={add} leftIcon={<Plus className="size-4" />}>
          {t("common.add")}
        </Button>
      </div>
    </div>
  );
}

function ContactsEditor({ profileId }: { profileId: string }) {
  const { t } = useI18n();
  const snap = useSnapshot();
  const contacts = snap.data.contacts.filter((c) => c.profileId === profileId);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  return (
    <div className="space-y-3">
      <ul className="space-y-1.5">
        {contacts.map((c) => (
          <li key={c.id} className="flex items-center gap-3 rounded-xl border border-line px-3 py-2 text-[14px]">
            <Phone className="size-4 text-text-3" aria-hidden />
            <span className="flex-1">
              {c.name} <span className="text-text-3">· {c.phone}</span>
            </span>
            <IconButton label={t("common.remove")} size="sm" onClick={() => getStore().remove("contacts", c.id)}>
              <X className="size-3.5" />
            </IconButton>
          </li>
        ))}
      </ul>
      <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <Input aria-label={t("onboarding.health.contactName")} placeholder={t("onboarding.health.contactName")} value={name} onChange={(e) => setName(e.target.value)} />
        <Input aria-label={t("onboarding.health.contactPhone")} placeholder={t("onboarding.health.contactPhone")} type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <Button
          variant="secondary"
          leftIcon={<Plus className="size-4" />}
          onClick={() => {
            if (!name.trim() || !phone.trim()) return;
            getStore().upsert("contacts", { id: createId(), profileId, name: name.trim(), phone: phone.trim() });
            setName("");
            setPhone("");
          }}
        >
          {t("common.add")}
        </Button>
      </div>
    </div>
  );
}

export function FamilyView() {
  const { t } = useI18n();
  const toast = useToast();
  const snap = useSnapshot();
  const [editing, setEditing] = useState<FamilyProfile | null>(null);
  const [open, setOpen] = useState(false);
  const hasSelf = snap.profiles.some((p) => p.relationship === "self");

  const save = (v: Values) => {
    const p: FamilyProfile = {
      id: editing?.id ?? createId(),
      name: v.name.trim(),
      relationship: editing?.relationship === "self" ? "self" : v.relationship,
      birthDate: v.birthDate || undefined,
      sex: v.sex,
      pregnant: v.sex === "female" ? v.pregnant : false,
      heightCm: v.heightCm ? Number(v.heightCm) : undefined,
      weightKg: v.weightKg ? Number(v.weightKg) : undefined,
      conditions: v.conditions.split(",").map((c) => c.trim()).filter(Boolean),
      history: v.history?.trim() || undefined,
      avatarColor: v.avatarColor,
      createdAt: editing?.createdAt ?? new Date().toISOString(),
    };
    getStore().upsertProfile(p);
    toast(t("family.savedMsg"));
    setOpen(false);
    setEditing(null);
  };

  const recordCount = (id: string) => COLLECTIONS.reduce((n, c) => n + (snap.data[c] as { profileId: string }[]).filter((r) => r.profileId === id).length, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("family.title")}
        description={t("family.subtitle")}
        actions={
          <Button
            leftIcon={<UserPlus className="size-4" />}
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
          >
            {t("family.add")}
          </Button>
        }
      />
      <p className="flex items-center gap-2 text-[13px] text-text-3">
        <ShieldCheck className="size-4 text-success" aria-hidden /> {t("family.separationNote")}
      </p>

      <div className="space-y-4">
        {snap.profiles.map((p) => {
          const active = p.id === snap.activeProfileId;
          const age = ageFromBirthDate(p.birthDate);
          const allergies = snap.data.allergies.filter((a) => a.profileId === p.id);
          return (
            <Card key={p.id} variant={active ? "glow" : "default"} className="p-5 md:p-6">
              <div className="flex flex-col gap-5 md:flex-row md:items-start">
                <div className="flex flex-1 items-start gap-4">
                  <ProfileAvatar profile={p} size={52} />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-[18px] font-semibold">{p.name}</h2>
                      {active && <Badge tone="primary">{t("family.active")}</Badge>}
                      {p.relationship === "child" && (
                        <Badge tone="violet">
                          <Baby className="size-3" aria-hidden /> {t("family.relationships.child")}
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 text-[14px] text-text-2">
                      {t(`family.relationships.${p.relationship}`)}
                      {age !== undefined && ` · ${age < 2 && p.birthDate ? t("family.ageMonths", { n: ageInMonths(p.birthDate) ?? 0 }) : t("family.age", { n: age })}`}
                      {p.sex !== "unspecified" && ` · ${t(`family.sexes.${p.sex}`)}`}
                      {p.pregnant && ` · ${t("family.pregnant")}`}
                    </p>
                    <p className="mt-1 text-[12px] text-text-3">{t("family.records", { n: recordCount(p.id) })}</p>
                    {p.conditions.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {p.conditions.map((c) => (
                          <Badge key={c}>{c}</Badge>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {!active && (
                    <Button size="sm" variant="subtle" onClick={() => getStore().setActiveProfile(p.id)}>
                      {t("family.switchTo")}
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="secondary"
                    leftIcon={<Pencil className="size-3.5" />}
                    onClick={() => {
                      setEditing(p);
                      setOpen(true);
                    }}
                  >
                    {t("common.edit")}
                  </Button>
                  {p.relationship !== "self" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      leftIcon={<Trash2 className="size-3.5" />}
                      onClick={() => {
                        if (window.confirm(t("family.removeConfirm", { name: p.name }))) {
                          getStore().removeProfile(p.id);
                          toast(t("family.removed"));
                        }
                      }}
                    >
                      {t("family.removeProfile")}
                    </Button>
                  )}
                </div>
              </div>
              <details className="group mt-5 border-t border-line pt-4">
                <summary className="cursor-pointer list-none text-[13px] font-medium text-text-2 hover:text-text">
                  {t("family.allergies")} ({allergies.length}) · {t("family.contacts")}
                </summary>
                <div className="mt-4 grid gap-6 lg:grid-cols-2">
                  <div>
                    <p className="mb-2 text-[13px] font-semibold">{t("family.allergies")}</p>
                    <AllergyEditor profileId={p.id} allergies={allergies} />
                  </div>
                  <div>
                    <p className="mb-2 text-[13px] font-semibold">{t("family.contacts")}</p>
                    <ContactsEditor profileId={p.id} />
                  </div>
                </div>
              </details>
            </Card>
          );
        })}
      </div>

      <Modal
        open={open}
        onClose={() => {
          setOpen(false);
          setEditing(null);
        }}
        title={editing ? t("family.editProfile") : t("family.add")}
      >
        <ProfileForm
          key={editing?.id ?? "new"}
          profile={editing ?? undefined}
          hasSelf={hasSelf}
          onSubmit={save}
          onCancel={() => {
            setOpen(false);
            setEditing(null);
          }}
        />
      </Modal>
    </div>
  );
}
