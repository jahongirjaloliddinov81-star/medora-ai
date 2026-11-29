"use client";

import dynamic from "next/dynamic";
import { useMemo, useRef, useState } from "react";
import { Bone, Brain, ChevronDown, Crosshair, Eye, EyeOff, Focus, Layers, PersonStanding, Search, Spline } from "lucide-react";
import { BODY_REGIONS, REGION_GROUPS } from "@/config/body-regions";
import { ANATOMY_STRUCTURES, LAYER_SYSTEMS, structureLabel, type AnatomyLayer, type AnatomySex } from "@/lib/anatomy/catalog";
import { structureRegion } from "@/lib/anatomy/region-classifier";
import { useI18n } from "@/lib/localization/i18n";
import { useRenderTier } from "@/hooks/use-device";
import { Alert, Button, Checkbox, ChipToggle, Segmented, Skeleton, Slider } from "@/components/ui";
import type { AnatomyViewerHandle } from "./viewer/anatomy-viewer";
import { cn } from "@/lib/utils/cn";

const AnatomyViewer = dynamic(() => import("./viewer/anatomy-viewer").then((m) => m.AnatomyViewer), {
  ssr: false,
  loading: () => <Skeleton className="h-full w-full rounded-none" />,
});

const LAYER_ICONS: Record<AnatomyLayer, typeof Layers> = { skin: PersonStanding, muscles: Spline, skeleton: Bone, organs: Brain };

export interface RegionSelectorProps {
  selectedRegions: string[];
  selectedStructures: string[];
  defaultSex: AnatomySex;
  onPick: (regionId: string, structure: string | null) => void;
  onToggleRegion: (regionId: string) => void;
}

export function RegionSelector({ selectedRegions, selectedStructures, defaultSex, onPick, onToggleRegion }: RegionSelectorProps) {
  const { t } = useI18n();
  const tier = useRenderTier();
  const viewer = useRef<AnatomyViewerHandle>(null);
  const [sex, setSex] = useState<AnatomySex>(defaultSex);
  const [layer, setLayer] = useState<AnatomyLayer>("skin");
  const [ghost, setGhost] = useState(0);
  const [vessels, setVessels] = useState(true);
  const [nerves, setNerves] = useState(false);
  const [hidden, setHidden] = useState<string[]>([]);
  const [isolated, setIsolated] = useState<string[] | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [listOpen, setListOpen] = useState(false);
  const labelForRegion = (id: string) => t(`regions.${id}`);
  const noWebGL = tier === "none";

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    const regions = BODY_REGIONS.filter((r) => labelForRegion(r.id).toLowerCase().includes(q)).map((r) => ({ kind: "region" as const, id: r.id, label: labelForRegion(r.id) }));
    const structures = ANATOMY_STRUCTURES.filter((s) => s.system !== "joints" && s.system !== "skin" && (!s.sex || s.sex === sex) && s.label.toLowerCase().includes(q)).map((s) => ({
      kind: "structure" as const,
      id: s.key,
      label: s.label,
      system: s.system,
    }));
    return [...regions, ...structures].slice(0, 12);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, sex, t]);

  const pickStructure = (key: string, system: string) => {
    const nextLayer = (Object.entries(LAYER_SYSTEMS).find(([, systems]) => systems.includes(system as never))?.[0] ?? "organs") as AnatomyLayer;
    setLayer(nextLayer);
    setHidden((h) => h.filter((x) => x !== key));
    const region = structureRegion(key);
    if (region) onPick(region, key);
    setFocus(key);
    setTimeout(() => viewer.current?.focusStructure(key), 60);
    setQuery("");
  };

  return (
    <div className="grid h-full gap-4 lg:grid-cols-[250px_minmax(0,1fr)]">
      {/* Controls */}
      <div className="order-2 space-y-4 lg:order-1">
        {!noWebGL && (
          <>
            <fieldset>
              <legend className="mb-2 text-[12px] font-medium tracking-[0.08em] text-text-3 uppercase">{t("anatomy.layersTitle")}</legend>
              <div className="grid grid-cols-2 gap-1.5">
                {(["skin", "muscles", "skeleton", "organs"] as const).map((l) => {
                  const Icon = LAYER_ICONS[l];
                  return (
                    <button
                      key={l}
                      type="button"
                      aria-pressed={layer === l}
                      onClick={() => setLayer(l)}
                      className={cn("flex items-center gap-2 rounded-xl border px-3 py-2 text-[13px] font-medium transition-colors", layer === l ? "border-primary/40 bg-primary/10 text-primary" : "border-line text-text-2 hover:border-line-strong hover:text-text")}
                    >
                      <Icon className="size-4" aria-hidden /> {t(`anatomy.layers.${l}`)}
                    </button>
                  );
                })}
              </div>
              {layer === "organs" && <p className="mt-2 text-[12px] text-warning">{t("anatomy.internalNote")}</p>}
            </fieldset>

            {layer !== "skin" && (
              <div className="space-y-3 rounded-xl border border-line p-3">
                <label className="block text-[12px] text-text-2">
                  {t("anatomy.skinGhost")} · {Math.round(ghost * 100)}%
                  <span className="mt-2 block">
                    <Slider min={0} max={60} value={Math.round(ghost * 100)} onChange={(v) => setGhost(v / 100)} label={t("anatomy.skinGhost")} />
                  </span>
                </label>
                {layer === "organs" && (
                  <div className="space-y-2">
                    <Checkbox checked={vessels} onChange={setVessels} label={t("anatomy.systems.vessels")} />
                    <Checkbox checked={nerves} onChange={setNerves} label={t("anatomy.systems.nerves")} />
                  </div>
                )}
              </div>
            )}

            <div>
              <p className="mb-2 text-[12px] font-medium tracking-[0.08em] text-text-3 uppercase">{t("anatomy.body")}</p>
              <Segmented<AnatomySex>
                size="sm"
                label={t("anatomy.body")}
                value={sex}
                onChange={(v) => {
                  setSex(v);
                  setHidden([]);
                  setIsolated(null);
                }}
                options={[
                  { value: "female", label: t("family.sexes.female") },
                  { value: "male", label: t("family.sexes.male") },
                ]}
              />
            </div>
          </>
        )}

        <div className="relative">
          <label htmlFor="anatomy-search" className="sr-only">
            {t("anatomy.search")}
          </label>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-3" aria-hidden />
          <input
            id="anatomy-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("anatomy.search")}
            className="h-10 w-full rounded-xl border border-line bg-bg/70 pr-3 pl-9 text-[13px] text-text placeholder:text-text-3 focus:border-primary/60 focus:outline-none"
          />
          {results.length > 0 && (
            <ul className="absolute z-20 mt-1 max-h-72 w-full overflow-y-auto rounded-xl border border-line bg-surface-2 p-1 shadow-pop">
              {results.map((r) => (
                <li key={`${r.kind}-${r.id}`}>
                  <button
                    type="button"
                    onClick={() => (r.kind === "region" ? (onToggleRegion(r.id), setQuery("")) : pickStructure(r.id, r.system))}
                    className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] text-text-2 hover:bg-white/[0.05] hover:text-text"
                  >
                    <span>{r.label}</span>
                    <span className="text-[11px] text-text-3">{r.kind === "region" ? t("anatomy.region") : t(`anatomy.systems.${r.system}`)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {focus && !noWebGL && (
          <div className="rounded-xl border border-line p-3">
            <p className="text-[12px] text-text-3">{t("anatomy.structure")}</p>
            <p className="mt-0.5 text-[14px] font-medium text-text">{structureLabel(focus)}</p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              <Button size="sm" variant="secondary" leftIcon={<Focus className="size-3.5" />} onClick={() => viewer.current?.focusStructure(focus)}>
                {t("anatomy.focus")}
              </Button>
              <Button size="sm" variant="secondary" leftIcon={<Crosshair className="size-3.5" />} onClick={() => setIsolated(isolated ? null : [focus])}>
                {isolated ? t("anatomy.showAll") : t("anatomy.isolate")}
              </Button>
              <Button size="sm" variant="ghost" leftIcon={<EyeOff className="size-3.5" />} onClick={() => setHidden((h) => [...new Set([...h, focus])])}>
                {t("anatomy.hide")}
              </Button>
            </div>
          </div>
        )}
        {(hidden.length > 0 || isolated) && (
          <Button
            size="sm"
            variant="subtle"
            leftIcon={<Eye className="size-3.5" />}
            onClick={() => {
              setHidden([]);
              setIsolated(null);
            }}
          >
            {t("anatomy.showAll")} {hidden.length > 0 && `(${hidden.length})`}
          </Button>
        )}

        <div className="rounded-xl border border-line">
          <button type="button" aria-expanded={listOpen || noWebGL} onClick={() => setListOpen((v) => !v)} className="flex w-full items-center justify-between px-3 py-2.5 text-[13px] font-medium text-text-2 hover:text-text">
            {t("anatomy.listView")}
            <ChevronDown className={cn("size-4 transition-transform", (listOpen || noWebGL) && "rotate-180")} aria-hidden />
          </button>
          {(listOpen || noWebGL) && (
            <div className="max-h-[420px] space-y-4 overflow-y-auto border-t border-line p-3">
              {REGION_GROUPS.map((g) => (
                <fieldset key={g}>
                  <legend className="mb-1.5 text-[11px] font-medium tracking-[0.08em] text-text-3 uppercase">{t(`anatomy.groups.${g}`)}</legend>
                  <div className="flex flex-wrap gap-1.5">
                    {BODY_REGIONS.filter((r) => r.group === g).map((r) => (
                      <ChipToggle key={r.id} selected={selectedRegions.includes(r.id)} onClick={() => onToggleRegion(r.id)}>
                        {labelForRegion(r.id)}
                      </ChipToggle>
                    ))}
                  </div>
                </fieldset>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Stage */}
      <div className="order-1 h-[62vh] min-h-[440px] overflow-hidden rounded-[var(--radius-lg)] border border-line bg-[radial-gradient(ellipse_at_50%_35%,rgba(83,216,232,0.09),transparent_62%)] lg:order-2 lg:h-[640px]">
        {noWebGL ? (
          <div className="flex h-full items-center justify-center p-6">
            <Alert tone="warning" title={t("anatomy.noWebgl")}>
              {t("anatomy.noWebglBody")}
            </Alert>
          </div>
        ) : tier === "pending" ? (
          <Skeleton className="h-full w-full rounded-none" />
        ) : (
          <AnatomyViewer
            ref={viewer}
            sex={sex}
            layer={layer}
            skinGhost={ghost}
            showVessels={vessels}
            showNerves={nerves}
            selectedRegions={selectedRegions}
            selectedStructures={selectedStructures}
            hidden={hidden}
            isolated={isolated}
            lite={tier === "lite"}
            labelForRegion={labelForRegion}
            onPick={(p) => {
              if (!p.regionId) return;
              onPick(p.regionId, p.structure);
              setFocus(p.structure);
            }}
          />
        )}
      </div>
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
