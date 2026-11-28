import type { FamilyProfile } from "@/types/health";

export function ProfileAvatar({ profile, size = 32 }: { profile: Pick<FamilyProfile, "name" | "avatarColor">; size?: number }) {
  const initials = profile.name
    .split(/\s+/)
    .map((s) => s[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.38,
        color: profile.avatarColor,
        background: `color-mix(in oklab, ${profile.avatarColor} 16%, #101622)`,
        boxShadow: `inset 0 0 0 1px color-mix(in oklab, ${profile.avatarColor} 40%, transparent)`,
      }}
    >
      {initials || "?"}
    </span>
  );
}
