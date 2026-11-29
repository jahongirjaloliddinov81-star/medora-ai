import Image from "next/image";
import { cn } from "@/lib/utils/cn";

/**
 * Pre-rendered image of the real anatomy model (Open Anatomy 3D, CC BY 4.0), used where
 * loading the interactive 3D viewer would be too heavy (landing page, sign-in).
 * Regenerate with `node scripts/render-anatomy.mjs` against a running server.
 */
export function AnatomyRender({ view = "front", className, priority, alt }: { view?: "front" | "back" | "muscles" | "organs"; className?: string; priority?: boolean; alt: string }) {
  return (
    <div className={cn("relative", className)}>
      <Image src={`/images/anatomy/body-${view}.png`} alt={alt} fill sizes="(max-width: 768px) 80vw, 520px" className="object-contain" priority={priority} />
    </div>
  );
}
