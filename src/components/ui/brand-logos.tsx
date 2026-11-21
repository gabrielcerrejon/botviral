export type BrandKind =
  | "chatgpt"
  | "flow"
  | "youtube"
  | "instagram"
  | "tiktok"
  | "firestore"
  | "ai";

export type BrandSize = "sm" | "md" | "lg";

/** Colorful square brand tile used across shortcuts, social accounts and API tutorials. */
export function BrandLogo({
  brand,
  slot,
  size = "md",
}: {
  brand: BrandKind;
  slot?: number;
  size?: BrandSize;
}) {
  const slotClass = brand === "flow" && slot !== undefined ? ` brand-tile-flow-${(slot % 3) + 1}` : "";
  return (
    <span className={`brand-tile brand-tile-${brand}${slotClass} brand-tile-${size}`} aria-hidden="true">
      {brand === "chatgpt" && (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3a4.2 4.2 0 0 1 3.7 2.2 4.2 4.2 0 0 1 5.1 4.1 4.2 4.2 0 0 1-1.6 3.3 4.2 4.2 0 0 1-1.3 5.7 4.2 4.2 0 0 1-3.9.4A4.2 4.2 0 0 1 8.3 20a4.2 4.2 0 0 1-5.1-4.1 4.2 4.2 0 0 1 1.6-3.3 4.2 4.2 0 0 1 1.3-5.7 4.2 4.2 0 0 1 3.9-.4A4.2 4.2 0 0 1 12 3Z" />
          <path d="M9.5 10.5 12 9l2.5 1.5v3L12 15l-2.5-1.5v-3Z" />
        </svg>
      )}
      {brand === "flow" && (
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M10.5 3.5 12.1 8l4.5 1.6-4.5 1.6-1.6 4.5-1.6-4.5L4.4 9.6 8.9 8l1.6-4.5Zm7.2 9.8.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9.9-2.4Z" />
        </svg>
      )}
      {brand === "youtube" && (
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M21.2 7.8a2.7 2.7 0 0 0-1.9-1.9C17.6 5.4 12 5.4 12 5.4s-5.6 0-7.3.5a2.7 2.7 0 0 0-1.9 1.9C2.3 9.5 2.3 12 2.3 12s0 2.5.5 4.2a2.7 2.7 0 0 0 1.9 1.9c1.7.5 7.3.5 7.3.5s5.6 0 7.3-.5a2.7 2.7 0 0 0 1.9-1.9c.5-1.7.5-4.2.5-4.2s0-2.5-.5-4.2ZM10.1 14.8V9.2l4.9 2.8-4.9 2.8Z" />
        </svg>
      )}
      {brand === "instagram" && (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="4" width="16" height="16" rx="4.5" />
          <circle cx="12" cy="12" r="3.6" />
          <circle cx="16.8" cy="7.2" r="1" fill="currentColor" stroke="none" />
        </svg>
      )}
      {brand === "tiktok" && (
        <svg viewBox="0 0 24 24" fill="none">
          <path
            d="M15.4 4.5c.8 1.5 2 2.5 3.6 2.8v2.6a6.4 6.4 0 0 1-3.6-1.1v5.6a4.9 4.9 0 1 1-4.9-4.9c.3 0 .6 0 .9.1v2.7a2.3 2.3 0 1 0 1.6 2.2V4.5h2.4Z"
            fill="#25F4EE"
            transform="translate(-0.7 -0.6)"
          />
          <path
            d="M15.4 4.5c.8 1.5 2 2.5 3.6 2.8v2.6a6.4 6.4 0 0 1-3.6-1.1v5.6a4.9 4.9 0 1 1-4.9-4.9c.3 0 .6 0 .9.1v2.7a2.3 2.3 0 1 0 1.6 2.2V4.5h2.4Z"
            fill="#FE2C55"
            transform="translate(0.7 0.6)"
          />
          <path
            d="M15.4 4.5c.8 1.5 2 2.5 3.6 2.8v2.6a6.4 6.4 0 0 1-3.6-1.1v5.6a4.9 4.9 0 1 1-4.9-4.9c.3 0 .6 0 .9.1v2.7a2.3 2.3 0 1 0 1.6 2.2V4.5h2.4Z"
            fill="#FFFFFF"
          />
        </svg>
      )}
      {brand === "firestore" && (
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M5.6 15.8 8.3 4.7c.2-.8 1.3-.9 1.7-.2l2.4 4.5 2.5-2.6c.5-.5 1.4-.3 1.6.4l2.4 9L12 19.8l-6.4-4Z" />
        </svg>
      )}
      {brand === "ai" && (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3.5 14 9l5.5 2-5.5 2-2 5.5-2-5.5L4.5 11 10 9l2-5.5Z" fill="currentColor" stroke="none" />
          <circle cx="18.5" cy="17.5" r="1.5" fill="currentColor" stroke="none" />
        </svg>
      )}
    </span>
  );
}
