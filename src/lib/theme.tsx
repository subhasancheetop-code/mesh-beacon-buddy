import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

export type AccentTheme = "purple" | "red" | "blue";
export type Mode = "light" | "dark";

export const accentThemes: { id: AccentTheme; label: string; note: string; swatch: string[] }[] = [
  {
    id: "purple",
    label: "Purple",
    note: "Calm signal violet",
    swatch: ["#efbfff", "#d896ff", "#be29ec", "#800080", "#660066"],
  },
  {
    id: "red",
    label: "Red",
    note: "High-alert emergency",
    swatch: ["#ffbaba", "#ff7b7b", "#ff5252", "#ff0000", "#a70000"],
  },
  {
    id: "blue",
    label: "Blue",
    note: "Rescue command blue",
    swatch: ["#bac2ff", "#4e91fd", "#2c2cff", "#0229bf", "#00059f"],
  },
];

const THEME_KEY = "beaconmesh:accent";
const MODE_KEY = "beaconmesh:mode";

type ThemeContextValue = {
  accent: AccentTheme;
  mode: Mode;
  setAccent: (a: AccentTheme) => void;
  setMode: (m: Mode) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function applyTheme(accent: AccentTheme, mode: Mode) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.classList.remove("theme-purple", "theme-red", "theme-blue");
  root.classList.add(`theme-${accent}`);
  root.classList.toggle("dark", mode === "dark");
  root.style.colorScheme = mode;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [accent, setAccentState] = useState<AccentTheme>("purple");
  const [mode, setModeState] = useState<Mode>("dark");

  useEffect(() => {
    const storedAccent = localStorage.getItem(THEME_KEY) as AccentTheme | null;
    const storedMode = localStorage.getItem(MODE_KEY) as Mode | null;
    if (storedAccent) setAccentState(storedAccent);
    if (storedMode) setModeState(storedMode);
  }, []);

  useEffect(() => {
    applyTheme(accent, mode);
  }, [accent, mode]);

  const setAccent = useCallback((a: AccentTheme) => {
    setAccentState(a);
    localStorage.setItem(THEME_KEY, a);
  }, []);

  const setMode = useCallback((m: Mode) => {
    setModeState(m);
    localStorage.setItem(MODE_KEY, m);
  }, []);

  return (
    <ThemeContext.Provider value={{ accent, mode, setAccent, setMode }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}

export const themeInitScript = `(function(){try{var a=localStorage.getItem('${THEME_KEY}')||'purple';var m=localStorage.getItem('${MODE_KEY}')||'dark';var r=document.documentElement;r.classList.add('theme-'+a);if(m==='dark')r.classList.add('dark');r.style.colorScheme=m;}catch(e){}})();`;
