"use client";

import { RotateCcw } from "lucide-react";
import { Button, ErrorState, LinkButton } from "@/components/ui";
import { useI18n } from "@/lib/localization/i18n";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useI18n();
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg items-center px-4">
      <div className="w-full">
        <ErrorState
          title={t("errors.title")}
          description={t("errors.body")}
          action={
            <div className="flex gap-2">
              <Button variant="secondary" leftIcon={<RotateCcw className="size-4" />} onClick={reset}>
                {t("common.retry")}
              </Button>
              <LinkButton href="/emergency" variant="outline">
                {t("nav.emergency")}
              </LinkButton>
            </div>
          }
        />
      </div>
    </main>
  );
}
