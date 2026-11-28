"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { Clock, ExternalLink, Globe, List, LocateFixed, Map as MapIcon, MapPin, Navigation, Phone, Search, Siren } from "lucide-react";
import type { Facility } from "@/types/medicine";
import { useI18n } from "@/lib/localization/i18n";
import { useSnapshot } from "@/lib/database/client";
import { getCountry } from "@/config/countries";
import { getJSON, postJSON } from "@/lib/api/client";
import { directionsUrl, distanceKm } from "@/lib/maps/geo";
import { Alert, Badge, Button, Card, ChipToggle, EmptyState, ErrorState, Input, PageHeader, Segmented, Select, Skeleton } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

const FacilityMap = dynamic(() => import("@/components/maps/facility-map"), { ssr: false, loading: () => <Skeleton className="h-full w-full rounded-none" /> });

type Category = "emergency" | "hospital" | "clinic" | "doctors" | "pharmacy" | "dentist";
const CATEGORIES: Category[] = ["emergency", "hospital", "clinic", "doctors", "pharmacy", "dentist"];

export function HealthcareView() {
  const { t } = useI18n();
  const snap = useSnapshot();
  const country = getCountry(snap.preferences.country);
  const [emergencyMode] = useState(() => typeof window !== "undefined" && new URLSearchParams(window.location.search).get("mode") === "emergency");
  const [categories, setCategories] = useState<Category[]>(emergencyMode ? ["emergency", "hospital"] : ["hospital", "clinic", "pharmacy"]);
  const [radius, setRadius] = useState(emergencyMode ? 8000 : 3000);
  const [center, setCenter] = useState<[number, number] | null>(null);
  const [user, setUser] = useState<[number, number] | undefined>();
  const [place, setPlace] = useState("");
  const [placeResults, setPlaceResults] = useState<{ label: string; lat: number; lon: number }[]>([]);
  const [status, setStatus] = useState<"idle" | "locating" | "loading" | "done" | "error" | "denied">("idle");
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [selected, setSelected] = useState<string | undefined>();
  const [mobileView, setMobileView] = useState<"list" | "map">("list");

  const load = async (c: [number, number], cats = categories, r = radius) => {
    setCenter(c);
    setStatus("loading");
    const res = await postJSON<{ ok: boolean; facilities: Facility[] }>("/api/healthcare", { lat: c[0], lon: c[1], radius: r, categories: cats.length ? cats : ["hospital"] });
    if (!res.ok) return setStatus("error");
    setFacilities(res.data.facilities);
    setStatus("done");
  };

  const locate = () => {
    if (!("geolocation" in navigator)) return setStatus("denied");
    setStatus("locating");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const c: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        setUser(c);
        void load(c);
      },
      () => setStatus("denied"),
      { enableHighAccuracy: true, timeout: 12000 },
    );
  };

  const searchPlace = async () => {
    if (place.trim().length < 2) return;
    const r = await getJSON<{ ok: boolean; results: { label: string; lat: number; lon: number }[] }>(`/api/geocode?q=${encodeURIComponent(place.trim())}`);
    if (r.ok) setPlaceResults(r.data.results);
    else setStatus("error");
  };

  const ref = user ?? center ?? undefined;
  const sorted = useMemo(() => {
    const withDist = facilities.map((f) => ({ f, d: ref ? distanceKm(ref, [f.lat, f.lon]) : 0 }));
    return withDist.sort((a, b) => (emergencyMode ? Number(b.f.emergency) - Number(a.f.emergency) : 0) || a.d - b.d);
  }, [facilities, ref, emergencyMode]);

  const toggleCategory = (c: Category) => {
    const next = categories.includes(c) ? categories.filter((x) => x !== c) : [...categories, c];
    setCategories(next);
    if (center) void load(center, next);
  };

  const selectedFacility = facilities.find((f) => f.id === selected);

  return (
    <div className="space-y-5">
      <PageHeader title={t("healthcare.title")} description={t("healthcare.subtitle")} />

      {emergencyMode && (
        <div className="flex flex-wrap items-center gap-3 rounded-[var(--radius-lg)] border border-emergency/40 bg-emergency/[0.08] p-4">
          <Siren className="size-5 text-emergency" aria-hidden />
          <p className="flex-1 text-[14px] text-text">{t("healthcare.emergencyMode")}</p>
          <a href={`tel:${country.primaryEmergency.number}`} className="inline-flex h-10 items-center gap-2 rounded-xl bg-emergency px-4 text-[14px] font-semibold text-white">
            <Phone className="size-4" aria-hidden /> {t("emergency.call", { number: country.primaryEmergency.number })}
          </a>
        </div>
      )}

      <Card className="space-y-4 p-4 md:p-5">
        <div className="flex flex-col gap-3 lg:flex-row">
          <Button onClick={locate} loading={status === "locating"} leftIcon={<LocateFixed className="size-4" />} className="lg:w-auto">
            {status === "locating" ? t("healthcare.locating") : t("healthcare.useLocation")}
          </Button>
          <form
            className="flex flex-1 gap-2"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              void searchPlace();
            }}
          >
            <Input aria-label={t("healthcare.searchPlaceLabel")} placeholder={t("healthcare.searchPlace")} value={place} onChange={(e) => setPlace(e.target.value)} />
            <Button type="submit" variant="secondary" aria-label={t("common.search")}>
              <Search className="size-4" />
            </Button>
          </form>
          <div className="lg:w-36">
            <Select
              aria-label={t("healthcare.radius")}
              value={radius}
              onChange={(e) => {
                const r = Number(e.target.value);
                setRadius(r);
                if (center) void load(center, categories, r);
              }}
            >
              {[1000, 3000, 5000, 8000, 15000].map((r) => (
                <option key={r} value={r}>
                  {r / 1000} km
                </option>
              ))}
            </Select>
          </div>
        </div>
        {placeResults.length > 0 && (
          <ul className="space-y-1 rounded-xl border border-line bg-bg/60 p-1.5">
            {placeResults.map((p) => (
              <li key={`${p.lat},${p.lon}`}>
                <button
                  type="button"
                  className="w-full rounded-lg px-3 py-2 text-left text-[13px] text-text-2 hover:bg-white/[0.04] hover:text-text"
                  onClick={() => {
                    setPlaceResults([]);
                    setPlace(p.label.split(",")[0] ?? p.label);
                    void load([p.lat, p.lon]);
                  }}
                >
                  <MapPin className="mr-2 inline size-3.5" aria-hidden />
                  {p.label}
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <ChipToggle key={c} selected={categories.includes(c)} onClick={() => toggleCategory(c)} tone={c === "emergency" ? "danger" : "primary"}>
              {t(`healthcare.categories.${c}`)}
            </ChipToggle>
          ))}
        </div>
        {status === "denied" && <Alert tone="warning">{t("healthcare.permissionDenied")}</Alert>}
      </Card>

      {status === "idle" || status === "denied" || (status === "locating" && !center) ? (
        <EmptyState icon={<MapPin className="size-5" />} title={t("healthcare.startTitle")} description={t("healthcare.startBody")} />
      ) : status === "error" ? (
        <ErrorState title={t("errors.title")} description={t("healthcare.error")} action={center ? <Button variant="secondary" onClick={() => void load(center)}>{t("common.retry")}</Button> : undefined} />
      ) : (
        <>
          <div className="lg:hidden">
            <Segmented<"list" | "map">
              label={t("healthcare.mapView")}
              value={mobileView}
              onChange={setMobileView}
              options={[
                { value: "list", label: <span className="inline-flex items-center gap-1.5"><List className="size-3.5" aria-hidden />{t("healthcare.listView")}</span> },
                { value: "map", label: <span className="inline-flex items-center gap-1.5"><MapIcon className="size-3.5" aria-hidden />{t("healthcare.mapView")}</span> },
              ]}
            />
          </div>
          <div className="grid gap-5 lg:grid-cols-[400px_minmax(0,1fr)]">
            <section className={cn("space-y-2", mobileView === "map" && "hidden lg:block")} aria-live="polite">
              <p className="text-[13px] text-text-3">{status === "loading" ? t("common.loading") : t("healthcare.results", { n: facilities.length })}</p>
              {status === "loading" ? (
                [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-24 rounded-[var(--radius-lg)]" />)
              ) : facilities.length === 0 ? (
                <EmptyState icon={<MapPin className="size-5" />} title={t("healthcare.noResults")} description={t("healthcare.noResultsBody")} />
              ) : (
                <ul className="max-h-[640px] space-y-2 overflow-y-auto pr-1">
                  {sorted.map(({ f, d }) => (
                    <li key={f.id}>
                      <button
                        type="button"
                        aria-pressed={f.id === selected}
                        onClick={() => setSelected(f.id)}
                        className={cn("w-full rounded-[var(--radius-lg)] border p-4 text-left transition-colors", f.id === selected ? "border-primary/40 bg-primary/[0.05]" : "border-line bg-surface hover:border-line-strong")}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-[15px] font-medium text-text">{f.name ?? t("healthcare.unnamed")}</p>
                          {ref && <span className="shrink-0 font-mono text-[12px] text-text-3">{t("healthcare.distance", { km: d.toFixed(1) })}</span>}
                        </div>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          <Badge>{t(`healthcare.categories.${f.category}`) === `healthcare.categories.${f.category}` ? f.category : t(`healthcare.categories.${f.category}`)}</Badge>
                          {f.emergency && <Badge tone="danger">{t("healthcare.emergencyDept")}</Badge>}
                        </div>
                        {f.address && <p className="mt-2 text-[12px] text-text-3">{f.address}</p>}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section className={cn("space-y-4", mobileView === "list" && "hidden lg:block")}>
              <div className="h-[460px] overflow-hidden rounded-[var(--radius-lg)] border border-line lg:h-[520px]">{center && <FacilityMap center={center} radius={radius} facilities={facilities} selectedId={selected} onSelect={setSelected} userLocation={user} />}</div>
              {selectedFacility && (
                <Card className="p-5">
                  <h2 className="text-[17px] font-semibold">{selectedFacility.name ?? t("healthcare.unnamed")}</h2>
                  {selectedFacility.address && <p className="mt-1 text-[13px] text-text-2">{selectedFacility.address}</p>}
                  <dl className="mt-4 space-y-2 text-[14px]">
                    {selectedFacility.openingHours && (
                      <div className="flex gap-2">
                        <Clock className="mt-0.5 size-4 text-text-3" aria-hidden />
                        <dt className="sr-only">{t("healthcare.hours")}</dt>
                        <dd className="text-text-2">{selectedFacility.openingHours}</dd>
                      </div>
                    )}
                  </dl>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <a href={directionsUrl(user, [selectedFacility.lat, selectedFacility.lon])} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-[14px] font-medium text-primary-ink">
                      <Navigation className="size-4" aria-hidden /> {t("healthcare.directions")}
                    </a>
                    {selectedFacility.phone && (
                      <a href={`tel:${selectedFacility.phone.split(";")[0]?.trim()}`} className="inline-flex h-10 items-center gap-2 rounded-xl border border-line px-4 text-[14px] text-text">
                        <Phone className="size-4" aria-hidden /> {t("healthcare.call")}
                      </a>
                    )}
                    {selectedFacility.website && (
                      <a href={selectedFacility.website} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-2 rounded-xl border border-line px-4 text-[14px] text-text">
                        <Globe className="size-4" aria-hidden /> {t("healthcare.website")}
                      </a>
                    )}
                    <a href={selectedFacility.osmUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-1.5 px-2 text-[13px] text-text-3 hover:text-text">
                      {t("healthcare.viewOnOsm")} <ExternalLink className="size-3" aria-hidden />
                    </a>
                  </div>
                </Card>
              )}
              <p className="text-[12px] text-text-3">{t("healthcare.osmNote")}</p>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
