"use client";

import { Component, Suspense, forwardRef, useImperativeHandle, useRef, useState, type ReactNode } from "react";
import { Canvas } from "@react-three/fiber";
import { useProgress } from "@react-three/drei";
import { Minus, Plus, RotateCcw } from "lucide-react";
import { useI18n } from "@/lib/localization/i18n";
import { IconButton } from "@/components/ui";
import { ANATOMY_ATTRIBUTION, ANATOMY_ATTRIBUTION_URL, structureLabel } from "@/lib/anatomy/catalog";
import { AnatomyScene, type AnatomyPick, type AnatomySceneHandle, type AnatomySceneProps, type CameraView } from "./anatomy-scene";
import { cn } from "@/lib/utils/cn";

class ViewerErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function LoadingOverlay() {
  const { progress, active } = useProgress();
  const { t } = useI18n();
  if (!active && progress >= 100) return null;
  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3" role="status" aria-live="polite">
      <div className="h-1 w-48 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${Math.max(4, progress)}%` }} />
      </div>
      <p className="text-[12px] text-text-3">
        {t("anatomy.loading3d")} {Math.round(progress)}%
      </p>
    </div>
  );
}

export type AnatomyViewerHandle = AnatomySceneHandle;

type ViewerProps = Omit<AnatomySceneProps, "onHover"> & { className?: string; onError?: () => void; labelForRegion: (id: string) => string };

export const AnatomyViewer = forwardRef<AnatomyViewerHandle, ViewerProps>(function AnatomyViewer({ className, labelForRegion, onError, ...scene }, ref) {
  const { t } = useI18n();
  const inner = useRef<AnatomySceneHandle>(null);
  const box = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<CameraView>("front");
  const [tip, setTip] = useState<{ x: number; y: number; title: string; sub?: string } | null>(null);

  useImperativeHandle(ref, () => ({
    setView: (v) => inner.current?.setView(v),
    zoom: (f) => inner.current?.zoom(f),
    reset: () => inner.current?.reset(),
    focusStructure: (k) => inner.current?.focusStructure(k),
  }));

  const onHover = (pick: AnatomyPick | null, cx: number, cy: number) => {
    const rect = box.current?.getBoundingClientRect();
    if (!pick || !rect || !pick.regionId) return setTip(null);
    setTip({
      x: cx - rect.left,
      y: cy - rect.top,
      title: pick.structure ? structureLabel(pick.structure) : labelForRegion(pick.regionId),
      sub: pick.structure ? labelForRegion(pick.regionId) : undefined,
    });
  };

  const fallback = (
    <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
      <p className="text-[15px] font-medium text-text">{t("anatomy.loadError")}</p>
      <p className="max-w-sm text-[13px] text-text-2">{t("anatomy.loadErrorBody")}</p>
    </div>
  );

  return (
    <div ref={box} className={cn("relative h-full w-full touch-none select-none", className)}>
      <ViewerErrorBoundary fallback={fallback}>
        <Canvas
          dpr={scene.lite ? 1 : [1, 1.75]}
          camera={{ fov: 30, near: 0.02, far: 30, position: [0, 1, 6] }}
          gl={{ antialias: !scene.lite, alpha: true, powerPreference: "high-performance" }}
          onCreated={({ gl }) => {
            gl.domElement.style.cursor = "grab";
            gl.domElement.addEventListener("webglcontextlost", () => onError?.());
          }}
        >
          <Suspense fallback={null}>
            <AnatomyScene ref={inner} {...scene} onHover={onHover} />
          </Suspense>
        </Canvas>
        <LoadingOverlay />
      </ViewerErrorBoundary>

      {tip && (
        <div data-anatomy-overlay className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[calc(100%+14px)] rounded-lg border border-line bg-surface-3/95 px-2.5 py-1.5 text-center shadow-pop" style={{ left: tip.x, top: tip.y }}>
          <p className="text-[12px] font-medium whitespace-nowrap text-text">{tip.title}</p>
          {tip.sub && <p className="text-[11px] whitespace-nowrap text-primary">{tip.sub}</p>}
        </div>
      )}

      <div data-anatomy-overlay className="absolute top-3 left-1/2 flex -translate-x-1/2 gap-1 rounded-xl border border-line bg-bg/75 p-1 backdrop-blur" role="group" aria-label={t("anatomy.views")}>
        {(["front", "back", "left", "right"] as const).map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={view === v}
            onClick={() => {
              setView(v);
              inner.current?.setView(v);
            }}
            className={cn("rounded-lg px-2.5 py-1 text-[12px] font-medium transition-colors", view === v ? "bg-surface-3 text-text" : "text-text-3 hover:text-text")}
          >
            {t(`anatomy.view.${v}`)}
          </button>
        ))}
      </div>

      <div data-anatomy-overlay className="absolute right-3 bottom-3 flex flex-col gap-1.5">
        <IconButton label={t("anatomy.zoomIn")} variant="solid" size="sm" onClick={() => inner.current?.zoom(0.75)}>
          <Plus className="size-4" />
        </IconButton>
        <IconButton label={t("anatomy.zoomOut")} variant="solid" size="sm" onClick={() => inner.current?.zoom(1.3)}>
          <Minus className="size-4" />
        </IconButton>
        <IconButton
          label={t("anatomy.reset")}
          variant="solid"
          size="sm"
          onClick={() => {
            setView("front");
            inner.current?.reset();
          }}
        >
          <RotateCcw className="size-4" />
        </IconButton>
      </div>

      <div data-anatomy-overlay className="pointer-events-none absolute bottom-3 left-3 max-w-[70%] space-y-0.5">
        <p className="hidden text-[11px] text-text-3 sm:block">{t("anatomy.rotate")}</p>
        <a href={ANATOMY_ATTRIBUTION_URL} target="_blank" rel="noopener noreferrer" title={ANATOMY_ATTRIBUTION} className="pointer-events-auto block text-[10px] text-text-3/80 hover:text-text-2">
          {t("anatomy.credit")}
        </a>
      </div>
    </div>
  );
});
