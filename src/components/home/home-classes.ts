// Shared layout classes for the homepage sections

export const HOME_PADDING_X_CLASS = "px-[clamp(1rem,0.5rem+2.5vw,2.5rem)]";

export const HOME_CONTAINER_CLASS = `mx-auto w-full max-w-[1180px] ${HOME_PADDING_X_CLASS}`;

export const HOME_SECTION_GAP_CLASS = "mt-[clamp(5rem,3rem+6vw,9rem)]";

export const SECTION_TITLE_CLASS =
  "text-[clamp(1.9rem,1.2rem+2.4vw,3rem)] font-bold leading-[1.02] tracking-[-0.03em] text-balance";

export const LARGE_BUTTON_CLASS = "h-11 px-5 text-base";

// The brand gradient: one blue, from the snippet color
export const BRAND_GRADIENT_CLASS = "bg-linear-95 from-blue-400 via-snippet to-blue-600";

// Surfaces of the mockups (panels, cards, editor) one step above the page background
export const SURFACE_CLASS = "bg-neutral-900/60";
export const RAISED_SURFACE_CLASS = "bg-neutral-900";
export const STRONG_BORDER_CLASS = "border-white/15";
