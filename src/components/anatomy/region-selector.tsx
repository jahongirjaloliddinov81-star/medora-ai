"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { Box, Layers, List, Minus, Plus, RotateCcw, ScanSearch } from "lucide-react";
import { BODY_REGIONS, REGION_GROUPS } from "@/config/body-regions";
import { useI18n } from "@/lib/localization/i18n";
import { useRenderTier } from "@/hooks/use-device";
import { Segmented, IconButton, Spinner, ChipToggle, Badge } from "@/components/ui";
import { BodyMap2D } from "./body-map-2d";
import type { AnatomyCanvasHandle } from "./anatomy-canvas";
import { cn } from "@/lib/utils/cn";

const AnatomyCanvas = dynamic(() => import("./anatomy-canvas"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center">
      <Spinner />
    </div>
  ),
});

type Mode = "3d" | "2d" | "list";

export function RegionSelector({ selected, onToggle }: { selected: string[]; onToggle: (id: string) => void }) {
  const { t } = useI18n();
  const tier = useRenderTier();
  const [modeOverride, setModeOverride] = useState<Mode | null>(null);
  const [view, setView] = useState<"front" | "back">("front");
  const [layer, setLayer] = useState<"external" | "internal">("external");
  const canvas = useRef<AnatomyCanvasHandle>(null);
  const mode: Mode = modeOverride ?? (tier === "full" || tier === "lite" ? "3d" : "2d");
  const labelFor = (id: string) => t(`regions.${id}`);

  const changeView = (v: "front" | "back") => {
    setView(v);
    canvas.current?.setView(v);
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center gap-2">
        <Segmented<Mode>
          size="sm"
          label={t("anatomy.modelView")}
          value={mode}
          onChange={setModeOverride}
          options={[
            ...(tier !== "none" ? [{ value: "3d" as const, label: <span className="inline-flex items-center gap-1.5"><Box className="size-3.5" aria-hidden />3D</span> }] : []),
            { value: "2d", label: <span className="inline-flex items-center gap-1.5"><ScanSearch className="size-3.5" aria-hidden />2D</span> },
            { value: "list", label: <span className="inline-flex items-center gap-1.5"><List className="size-3.5" aria-hidden />{t("anatomy.listView")}</span> },
          ]}
        />
        {mode !== "list" && (
          <Segmented<"front" | "back"> size="sm" label={t("anatomy.front")} value={view} onChange={changeView} options={[{ value: "front", label: t("anatomy.front") }, { value: "back", label: t("anatomy.back") }]} />
        )}
        <Segmented<"external" | "internal">
          size="sm"
          label={t("anatomy.internal")}
          value={layer}
          onChange={setLayer}
          options={[
            { value: "external", label: t("anatomy.external") },
            { value: "internal", label: <span className="inline-flex items-center gap-1.5"><Layers className="size-3.5" aria-hidden />{t("anatomy.internal")}</span> },
          ]}
        />
      </div>

      {layer === "internal" && <p className="mt-2 text-[12px] text-warning">{t("anatomy.internalNote")}</p>}

      {mode === "list" ? (
        <div className="mt-4 flex-1 space-y-5 overflow-y-auto pr-1">
          {REGION_GROUPS.filter((g) => (layer === "internal" ? g === "internal" : g !== "internal")).map((g) => (
            <fieldset key={g}>
              <legend className="mb-2 text-[12px] font-medium tracking-[0.08em] text-text-3 uppercase">{t(`anatomy.groups.${g}`)}</legend>
              <div className="flex flex-wrap gap-2">
                {BODY_REGIONS.filter((r) => r.group === g).map((r) => (
                  <ChipToggle key={r.id} selected={selected.includes(r.id)} onClick={() => onToggle(r.id)}>
                    {labelFor(r.id)}
                  </ChipToggle>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
      ) : (
        <div className="relative mt-3 min-h-[440px] flex-1 overflow-hidden rounded-[var(--radius-lg)] border border-line bg-[radial-gradient(ellipse_at_center,rgba(83,216,232,0.08),transparent_65%)]">
          <div className="bg-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden />
          {mode === "3d" ? (
            <>
              <AnatomyCanvas ref={canvas} layer={layer} selected={selected} onToggle={onToggle} labelFor={labelFor} />
              <div className="absolute right-3 bottom-3 flex flex-col gap-1.5">
                <IconButton label={t("anatomy.zoomIn")} variant="solid" size="sm" onClick={() => canvas.current?.zoom(0.8)}>
                  <Plus className="size-4" />
                </IconButton>
                <IconButton label={t("anatomy.zoomOut")} variant="solid" size="sm" onClick={() => canvas.current?.zoom(1.25)}>
                  <Minus className="size-4" />
                </IconButton>
                <IconButton
                  label={t("anatomy.reset")}
                  variant="solid"
                  size="sm"
                  onClick={() => {
                    setView("front");
                    canvas.current?.reset();
                  }}
                >
                  <RotateCcw className="size-4" />
                </IconButton>
              </div>
              <p className="pointer-events-none absolute bottom-3 left-3 text-[11px] text-text-3">{t("anatomy.rotate")}</p>
            </>
          ) : (
            <div className="flex h-full items-center justify-center p-4">
              <BodyMap2D view={view} layer={layer} selected={selected} onToggle={onToggle} labelFor={labelFor} className="max-h-[520px]" />
            </div>
          )}
          {tier === "none" && mode === "2d" && (
            <Badge className="absolute top-3 left-3">{t("anatomy.fallbackNotice")}</Badge>
          )}
        </div>
      )}
    </div>
  );
}

export function SelectedRegions({ selected, onRemove, onFocus, focused }: { selected: string[]; onRemove: (id: string) => void; onFocus: (id: string) => void; focused?: string }) {
  const { t } = useI18n();
  if (selected.length === 0) return <p className="text-[13px] text-text-3">{t("anatomy.noneSelected")}</p>;
  return (
    <ul className="flex flex-wrap gap-2" aria-label={t("anatomy.selected")}>
      {selected.map((id) => (
        <li key={id} className={cn("inline-flex items-center rounded-full border text-[13px]", focused === id ? "border-primary/50 bg-primary/12 text-primary" : "border-line bg-surface-2 text-text")}>
          <button type="button" onClick={() => onFocus(id)} className="py-1.5 pr-1 pl-3">
            {t(`regions.${id}`)}
          </button>
          <button type="button" onClick={() => onRemove(id)} aria-label={`${t("anatomy.removeRegion")}: ${t(`regions.${id}`)}`} className="rounded-full px-2 py-1.5 text-text-3 hover:text-text">
            ×
          </button>
        </li>
      ))}
    </ul>
  );
}
