import { Link } from "@tanstack/react-router";
import { Radio, MessageSquare, Map, Bot, Siren, BatteryMedium, Wifi } from "lucide-react";
import type { ReactNode } from "react";

const nav = [
  { to: "/", label: "SOS", icon: Siren },
  { to: "/mesh", label: "Mesh", icon: MessageSquare },
  { to: "/map", label: "Map", icon: Map },
  { to: "/assistant", label: "Aid AI", icon: Bot },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur-md">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <Link to="/" className="flex items-center gap-2">
            <span className="relative flex h-8 w-8 items-center justify-center rounded-md bg-primary/15 ring-1 ring-primary/40">
              <Radio className="h-4 w-4 text-primary" />
            </span>
            <span className="leading-none">
              <span className="block font-display text-base font-bold tracking-tight">
                BEACON<span className="text-primary">MESH</span>
              </span>
              <span className="label-mono block text-muted-foreground">offline first</span>
            </span>
          </Link>
          <div className="flex items-center gap-3 text-muted-foreground">
            <span className="flex items-center gap-1.5 text-xs">
              <span className="h-2 w-2 animate-pulse rounded-full bg-safe" />
              <span className="label-mono text-safe">mesh live</span>
            </span>
            <span className="hidden items-center gap-1 text-xs sm:flex">
              <Wifi className="h-3.5 w-3.5 opacity-40" />
              <span className="line-through opacity-60">net</span>
            </span>
            <span className="flex items-center gap-1 text-xs">
              <BatteryMedium className="h-3.5 w-3.5" />
              62%
            </span>
          </div>
        </div>
      </header>

      <main className="flex-1 px-4 pb-28 pt-5">{children}</main>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-border/70 bg-background/90 backdrop-blur-md">
        <div className="mx-auto grid w-full max-w-3xl grid-cols-4">
          {nav.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: to === "/" }}
              activeProps={{ className: "text-primary" }}
              inactiveProps={{ className: "text-muted-foreground" }}
              className="group flex flex-col items-center gap-1 py-3 transition-colors hover:text-foreground"
            >
              <Icon className="h-5 w-5" />
              <span className="label-mono">{label}</span>
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}