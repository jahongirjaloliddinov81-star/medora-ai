"use client";

import { useState } from "react";
import { ArrowLeft, BookOpen, ExternalLink } from "lucide-react";
import { useI18n } from "@/lib/localization/i18n";
import { Alert, Badge, ChipToggle, PageHeader } from "@/components/ui";
import { ARTICLES, type Article, type ArticleCategory } from "./articles";
import { formatDate } from "@/lib/utils/date";

const CATS: ("all" | ArticleCategory)[] = ["all", "symptoms", "firstAid", "sleep", "hydration", "activity", "nutrition", "mental", "prevention", "seekCare"];

function ArticleView({ article, onBack }: { article: Article; onBack: () => void }) {
  const { t, locale, intlLocale } = useI18n();
  return (
    <article className="mx-auto max-w-3xl">
      <button type="button" onClick={onBack} className="mb-6 inline-flex items-center gap-2 text-[14px] text-text-2 hover:text-text">
        <ArrowLeft className="size-4" aria-hidden /> {t("learn.back")}
      </button>
      <Badge tone="primary">{t(`learn.categories.${article.category}`)}</Badge>
      <h1 className="mt-4 text-[30px] leading-tight font-semibold md:text-[38px]">{article.title}</h1>
      <p className="mt-3 text-[17px] leading-relaxed text-text-2">{article.summary}</p>
      {locale !== "en" && <Alert className="mt-5">{t("learn.englishOnly")}</Alert>}
      <div className="mt-8 space-y-8">
        {article.sections.map((s) => (
          <section key={s.heading}>
            <h2 className="text-[19px] font-semibold">{s.heading}</h2>
            <ul className="mt-3 space-y-2.5">
              {s.points.map((p) => (
                <li key={p} className="flex gap-3 text-[15px] leading-relaxed text-text-2">
                  <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
                  {p}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <aside className="mt-10 rounded-[var(--radius-lg)] border border-line bg-surface p-5">
        <h2 className="text-[14px] font-semibold">{t("learn.sourcesTitle")}</h2>
        <ul className="mt-3 space-y-2.5">
          {article.sources.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="group inline-flex items-start gap-2 text-[14px] text-primary hover:underline">
                <ExternalLink className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                <span>
                  {s.title} <span className="text-text-3">— {s.organization}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-[12px] text-text-3">
          {t("learn.verified")}: {formatDate(article.linksCheckedAt, intlLocale)}
        </p>
        <p className="mt-2 text-[12px] leading-relaxed text-text-3">{t("learn.contentNote")}</p>
      </aside>
    </article>
  );
}

export function LearnView() {
  const { t } = useI18n();
  const [cat, setCat] = useState<"all" | ArticleCategory>("all");
  const [open, setOpen] = useState<Article | null>(null);
  if (open) return <ArticleView article={open} onBack={() => setOpen(null)} />;
  const list = ARTICLES.filter((a) => cat === "all" || a.category === cat);
  const [featured, ...rest] = list;
  return (
    <div className="space-y-6">
      <PageHeader title={t("learn.title")} description={t("learn.subtitle")} />
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
        {CATS.map((c) => (
          <ChipToggle key={c} selected={cat === c} onClick={() => setCat(c)}>
            {t(`learn.categories.${c}`)}
          </ChipToggle>
        ))}
      </div>
      {featured && (
        <button type="button" onClick={() => setOpen(featured)} className="group grid w-full gap-6 overflow-hidden rounded-[var(--radius-xl)] border border-line bg-gradient-to-br from-surface-2 to-surface p-6 text-left transition-colors hover:border-line-strong md:grid-cols-[1fr_auto] md:p-8">
          <div>
            <Badge tone="primary">{t(`learn.categories.${featured.category}`)}</Badge>
            <h2 className="mt-4 text-[24px] leading-tight font-semibold md:text-[30px]">{featured.title}</h2>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-text-2">{featured.summary}</p>
            <p className="mt-5 text-[13px] text-text-3">
              {t("learn.readingTime", { n: featured.minutes })} · {featured.sources.map((s) => s.organization).join(", ")}
            </p>
          </div>
          <BookOpen className="hidden size-24 text-primary/20 transition-colors group-hover:text-primary/35 md:block" aria-hidden />
        </button>
      )}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {rest.map((a) => (
          <button key={a.slug} type="button" onClick={() => setOpen(a)} className="flex flex-col rounded-[var(--radius-lg)] border border-line bg-surface p-5 text-left transition-colors hover:border-line-strong">
            <span className="text-[12px] text-primary">{t(`learn.categories.${a.category}`)}</span>
            <span className="mt-2 text-[17px] font-semibold text-text">{a.title}</span>
            <span className="mt-2 line-clamp-3 flex-1 text-[14px] leading-relaxed text-text-2">{a.summary}</span>
            <span className="mt-4 text-[12px] text-text-3">
              {t("learn.readingTime", { n: a.minutes })} · {a.sources[0]?.organization}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
