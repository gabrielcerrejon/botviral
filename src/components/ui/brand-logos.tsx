"use client";

import { useState } from "react";

export type BrandKind =
  | "chatgpt"
  | "flow"
  | "gemini"
  | "claude"
  | "perplexity"
  | "notebooklm"
  | "youtube"
  | "instagram"
  | "tiktok"
  | "notion"
  | "drive"
  | "firestore"
  | "ai"
  | "globe";

export type BrandSize = "sm" | "md" | "lg";

export const PRESET_BRAND_OPTIONS: {
  id: BrandKind;
  label: string;
}[] = [
  { id: "chatgpt", label: "ChatGPT" },
  { id: "flow", label: "Google Flow" },
  { id: "gemini", label: "Gemini" },
  { id: "claude", label: "Claude" },
  { id: "perplexity", label: "Perplexity" },
  { id: "notebooklm", label: "NotebookLM" },
  { id: "youtube", label: "YouTube" },
  { id: "tiktok", label: "TikTok" },
  { id: "instagram", label: "Instagram" },
  { id: "notion", label: "Notion" },
  { id: "drive", label: "Google Docs / Drive" },
  { id: "ai", label: "IA / Sparkles" },
  { id: "globe", label: "Web / Enlace" },
];

/** Colorful square brand tile used across shortcuts, social accounts, custom prompt buttons and API tutorials. */
export function BrandLogo({
  brand,
  slot,
  size = "md",
  bgColor,
}: {
  brand: BrandKind;
  slot?: number;
  size?: BrandSize;
  bgColor?: string;
}) {
  const slotClass =
    brand === "flow" && slot !== undefined ? ` brand-tile-flow-${(slot % 3) + 1}` : "";
  return (
    <span
      className={`brand-tile brand-tile-${brand}${slotClass} brand-tile-${size}`}
      style={bgColor ? { background: bgColor } : undefined}
      aria-hidden="true"
    >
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
      {brand === "gemini" && (
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2.5c.6 5.2 4.3 8.9 9.5 9.5-5.2.6-8.9 4.3-9.5 9.5-.6-5.2-4.3-8.9-9.5-9.5 5.2-.6 8.9-4.3 9.5-9.5Z" />
        </svg>
      )}
      {brand === "claude" && (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round">
          <path d="M12 3.5v17M3.5 12h17M5.8 5.8l12.4 12.4M18.2 5.8 5.8 18.2" />
        </svg>
      )}
      {brand === "perplexity" && (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3v18M4.5 7.5 12 12l7.5-4.5M5 16.5 12 12l7 4.5M7.5 4.5v5.2M16.5 4.5v5.2M7.5 14.3v5.2M16.5 14.3v5.2" />
        </svg>
      )}
      {brand === "notebooklm" && (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4.5" y="3.5" width="15" height="17" rx="2.5" />
          <path d="M8.5 8h7M8.5 12h7M8.5 16h4.5" />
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
      {brand === "notion" && (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4.5" y="4.5" width="15" height="15" rx="2.5" />
          <path d="M8.5 16V8l7 8V8" />
        </svg>
      )}
      {brand === "drive" && (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9.2 4.5h5.6l5.7 9.8-2.8 5.2H6.3l-2.8-5.2 5.7-9.8Z" />
          <path d="M3.5 14.3h17M9.2 4.5l5.7 9.8M14.8 4.5 9.1 14.3" />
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
      {brand === "globe" && (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="8.5" />
          <path d="M3.6 12h16.8M12 3.5c2.4 2.4 3.7 5.4 3.7 8.5s-1.3 6.1-3.7 8.5c-2.4-2.4-3.7-5.4-3.7-8.5s1.3-6.1 3.7-8.5Z" />
        </svg>
      )}
    </span>
  );
}

export function extractDomainFromUrl(rawUrl: string): string {
  const trimmed = (rawUrl ?? "").trim();
  if (!trimmed) return "";
  try {
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(withProtocol);
    return parsed.hostname.replace(/^www\./i, "");
  } catch {
    return trimmed
      .replace(/^https?:\/\//i, "")
      .replace(/^www\./i, "")
      .split("/")[0]
      .trim();
  }
}

export function getFaviconUrlForSite(rawUrl: string): string {
  const domain = extractDomainFromUrl(rawUrl);
  if (!domain || !domain.includes(".")) return "";
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`;
}

/**
 * Renders a user-configured logo for a prompt link button:
 * - "custom": uploaded image data URL or external image URL
 * - "favicon": automatic website favicon from the button's URL
 * - "badge": custom text/emoji badge with chosen background color
 * - "preset": built-in brand logo
 */
export function CustomPromptLogo({
  logoMode,
  presetBrand = "chatgpt",
  customLogoUrl = "",
  badgeText = "",
  bgColor = "",
  siteUrl = "",
  title = "",
  size = "md",
}: {
  logoMode: "preset" | "custom" | "favicon" | "badge";
  presetBrand?: BrandKind;
  customLogoUrl?: string;
  badgeText?: string;
  bgColor?: string;
  siteUrl?: string;
  title?: string;
  size?: BrandSize;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (logoMode === "custom" && customLogoUrl.trim() && failedSrc !== customLogoUrl.trim()) {
    const src = customLogoUrl.trim();
    return (
      <span
        className={`brand-tile brand-tile-custom brand-tile-${size}`}
        style={bgColor ? { background: bgColor } : undefined}
        aria-hidden="true"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt=""
          className="brand-tile-img"
          onError={() => setFailedSrc(src)}
        />
      </span>
    );
  }

  if (logoMode === "favicon") {
    const faviconSrc = getFaviconUrlForSite(siteUrl || "");
    if (faviconSrc && failedSrc !== faviconSrc) {
      return (
        <span
          className={`brand-tile brand-tile-favicon brand-tile-${size}`}
          style={bgColor ? { background: bgColor } : undefined}
          aria-hidden="true"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={faviconSrc}
            alt=""
            className="brand-tile-img is-favicon"
            onError={() => setFailedSrc(faviconSrc)}
          />
        </span>
      );
    }
  }

  if (logoMode === "badge") {
    const fallbackChars =
      (badgeText || title || "AI")
        .trim()
        .slice(0, 3)
        .toUpperCase() || "AI";
    return (
      <span
        className={`brand-tile brand-tile-badge brand-tile-${size}`}
        style={{ background: bgColor || "#11110f" }}
        aria-hidden="true"
      >
        <strong className="brand-tile-badge-text">{fallbackChars}</strong>
      </span>
    );
  }

  return <BrandLogo brand={presetBrand} size={size} bgColor={bgColor || undefined} />;
}
