/** @type {Partial<import('tailwindcss').Config>} */
export default {
  theme: {
    extend: {
      colors: {
        background: "var(--colors-background, #F7FAFC)",
        surface: "var(--colors-surface, #FFFFFF)",
        surfaceAlt: "var(--colors-surfaceAlt, #EAF2F7)",
        border: "var(--colors-border, #D6E3EC)",
        foreground: "var(--colors-foreground, #14222E)",
        foregroundMuted: "var(--colors-foregroundMuted, #5A6C7A)",
        accent: "var(--colors-accent, #F2594B)",
        accentForeground: "var(--colors-accentForeground, #FFFFFF)",
      },
      fontFamily: {
        display: ["var(--typography-fontFamily-display, 'Outfit', system-ui, sans-serif)"],
        body: ["var(--typography-fontFamily-body, 'Outfit', system-ui, sans-serif)"],
      },
      spacing: {
        base: "var(--spacing-base, 8px)",
      },
      borderRadius: {
        DEFAULT: "var(--shape-borderRadius-DEFAULT, 28px)",
      },
    },
  },
};
