import { Link } from "@tanstack/react-router";
import {
  MessageSquare,
  Map,
  Bot,
  Siren,
  Menu,
  Home,
  Settings,
  Info,
  Palette,
  Languages,
  UserRound,
  Sun,
  Moon,
  HardDrive,
} from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { useTheme } from "@/lib/theme";
import ravenLogo from "@/assets/raven-logo.png.asset.json";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetClose,
} from "@/components/ui/sheet";

const leftNav = [
  { to: "/", label: "Home", icon: Home },
  { to: "/mesh", label: "Chats", icon: MessageSquare },
] as const;

const rightNav = [
  { to: "/map", label: "Map", icon: Map },
  { to: "/assistant", label: "Aid AI", icon: Bot },
] as const;

const menu = [
  { to: "/profile", label: "Profile", icon: UserRound, note: "Your mesh identity" },
  { to: "/settings", label: "Settings", icon: Settings, note: "Radio, relay & privacy" },
  { to: "/data-storage", label: "Data & Storage", icon: HardDrive, note: "Storage & network usage" },
  { to: "/appearance", label: "Appearance", icon: Palette, note: "Theme & readability" },
  { to: "/language", label: "Language", icon: Languages, note: "Offline language packs" },
  { to: "/about", label: "About us", icon: Info, note: "Why RAVEN exists" },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const { mode, setMode } = useTheme();
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col">
      <header
        className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur-md"
        style={{ paddingTop: "env(safe-area-inset-top)" }}
      >
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <Link to="/" className="flex items-center gap-2">
            <span
              className="raven-logo-mark relative block h-8 w-8 shrink-0"
              style={{ "--raven-logo": `url(${ravenLogo.url})` } as CSSProperties}
              aria-hidden="true"
            >
              <img src={ravenLogo.url} alt="" className="h-full w-full object-contain opacity-0" />
            </span>
            <span className="leading-none">
              <span className="block font-display text-base font-bold tracking-tight">
                RAVEN
              </span>
              <span className="label-mono block text-muted-foreground">offline first</span>
            </span>
          </Link>
          <div className="flex items-center gap-3 text-muted-foreground">
            <span className="hidden items-center gap-1.5 text-xs sm:flex">
              <span className="h-2 w-2 animate-pulse rounded-full bg-safe" />
              <span className="label-mono text-safe">mesh live</span>
            </span>
            <button
              type="button"
              aria-label={mode === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              onClick={() => setMode(mode === "dark" ? "light" : "dark")}
              className="rounded-md border border-border/70 p-1.5 text-foreground transition-colors hover:bg-secondary/60"
            >
              {mode === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Sheet>
              <SheetTrigger
                aria-label="Open menu"
                className="rounded-md border border-border/70 p-1.5 text-foreground transition-colors hover:bg-secondary/60"
              >
                <Menu className="h-4 w-4" />
              </SheetTrigger>
              <SheetContent side="right" className="w-[86%] sm:max-w-sm">
                <SheetHeader>
                  <SheetTitle className="font-display tracking-tight">Features</SheetTitle>
                  <SheetDescription>Everything works without internet.</SheetDescription>
                </SheetHeader>
                <nav className="mt-6 space-y-2">
                  {menu.map(({ to, label, icon: Icon, note }) => (
                    <SheetClose asChild key={to}>
                      <Link
                        to={to}
                        className="flex items-center gap-3 rounded-lg border border-border/70 bg-card/60 px-3 py-3 transition-colors hover:border-primary/40 hover:bg-secondary/50"
                      >
                        <Icon className="h-4.5 w-4.5 text-primary" />
                        <span>
                          <span className="block text-sm font-medium">{label}</span>
                          <span className="label-mono block text-muted-foreground">{note}</span>
                        </span>
                      </Link>
                    </SheetClose>
                  ))}
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <main className="flex-1 px-4 pb-28 pt-5">{children}</main>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-border/70 bg-background/90 backdrop-blur-md">
        <div className="mx-auto grid w-full max-w-3xl grid-cols-5 items-end">
          {leftNav.map((item) => (
            <TabLink key={item.to} {...item} />
          ))}

          <div className="relative flex justify-center">
            <Link
              to="/sos"
              aria-label="SOS"
              className="sos-glow -mt-6 flex h-16 w-16 flex-col items-center justify-center rounded-full bg-danger text-destructive-foreground transition-transform active:scale-95"
            >
              <Siren className="h-5 w-5" />
              <span className="font-display text-xs font-bold tracking-widest">SOS</span>
            </Link>
          </div>

          {rightNav.map((item) => (
            <TabLink key={item.to} {...item} />
          ))}
        </div>
      </nav>
    </div>
  );
}

function TabLink({
  to,
  label,
  icon: Icon,
}: {
  to: string;
  label: string;
  icon: React.ElementType;
}) {
  return (
    <Link
      to={to}
      activeOptions={{ exact: to === "/" }}
      activeProps={{ className: "text-primary" }}
      inactiveProps={{ className: "text-muted-foreground" }}
      className="flex flex-col items-center gap-1 py-3 transition-colors hover:text-foreground"
    >
      <Icon className="h-5 w-5" />
      <span className="label-mono">{label}</span>
    </Link>
  );
}
