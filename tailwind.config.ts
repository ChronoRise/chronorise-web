import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./providers/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    container: { center: true, padding: "2rem", screens: { "2xl": "1400px" } },
    extend: {
      colors: {
        border:      "hsl(var(--border))",
        input:       "hsl(var(--input))",
        ring:        "hsl(var(--ring))",
        background:  "hsl(var(--background))",
        foreground:  "hsl(var(--foreground))",
        primary:     { DEFAULT: "hsl(var(--primary))", foreground: "hsl(var(--primary-foreground))" },
        secondary:   { DEFAULT: "hsl(var(--secondary))", foreground: "hsl(var(--secondary-foreground))" },
        destructive: { DEFAULT: "hsl(var(--destructive))", foreground: "hsl(var(--destructive-foreground))" },
        muted:       { DEFAULT: "hsl(var(--muted))", foreground: "hsl(var(--muted-foreground))" },
        accent:      { DEFAULT: "hsl(var(--accent))", foreground: "hsl(var(--accent-foreground))" },
        popover:     { DEFAULT: "hsl(var(--popover))", foreground: "hsl(var(--popover-foreground))" },
        card:        { DEFAULT: "hsl(var(--card))", foreground: "hsl(var(--card-foreground))" },
        brand:       { DEFAULT: "hsl(var(--brand))", dim: "hsl(var(--brand-dim))" },
        success:     "hsl(var(--success))",
        warning:     "hsl(var(--warning))",
        info:        "hsl(var(--info))",
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      keyframes: {
        "glow-pulse":  { "0%, 100%": { boxShadow: "0 0 12px hsl(262 83% 68% / 0.25), 0 0 30px hsl(262 83% 68% / 0.1)" }, "50%": { boxShadow: "0 0 20px hsl(262 83% 68% / 0.4), 0 0 60px hsl(262 83% 68% / 0.2)" } },
        shimmer:       { from: { backgroundPosition: "-200% center" }, to: { backgroundPosition: "200% center" } },
        float:         { "0%, 100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-6px)" } },
        "border-glow": { "0%, 100%": { borderColor: "hsl(262 83% 68% / 0.2)" }, "50%": { borderColor: "hsl(262 83% 68% / 0.7)" } },
        "count-up":    { from: { opacity: "0", transform: "translateY(8px)" }, to: { opacity: "1", transform: "translateY(0)" } },
        "slide-in-left": { from: { opacity: "0", transform: "translateX(-12px)" }, to: { opacity: "1", transform: "translateX(0)" } },
        "fade-in":     { from: { opacity: "0" }, to: { opacity: "1" } },
        "accordion-down": { from: { height: "0" }, to: { height: "var(--radix-accordion-content-height)" } },
        "accordion-up":   { from: { height: "var(--radix-accordion-content-height)" }, to: { height: "0" } },
      },
      animation: {
        "glow-pulse":     "glow-pulse 3s ease-in-out infinite",
        shimmer:          "shimmer 2.5s linear infinite",
        float:            "float 4s ease-in-out infinite",
        "border-glow":    "border-glow 3s ease-in-out infinite",
        "count-up":       "count-up 0.4s ease-out forwards",
        "slide-in-left":  "slide-in-left 0.3s ease-out forwards",
        "fade-in":        "fade-in 0.3s ease-out forwards",
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up":   "accordion-up 0.2s ease-out",
      },
      backgroundSize: {
        "200%": "200% auto",
      },
    },
  },
  plugins: [],
};
export default config;
