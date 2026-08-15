import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Lock, Send, Siren, Radio, PhoneCall, Users } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { initialMessages, type MeshMessage } from "@/lib/mesh-data";

export const Route = createFileRoute("/mesh")({
  head: () => ({
    meta: [
      { title: "Mesh Channel — Encrypted Offline Messaging | BeaconMesh" },
      {
        name: "description",
        content:
          "Send end-to-end encrypted messages and voice calls hop by hop across nearby phones — no internet, WiFi or SIM required.",
      },
      { property: "og:title", content: "Mesh Channel — Encrypted Offline Messaging" },
      {
        property: "og:description",
        content: "Hop-by-hop encrypted chat and calls across nearby devices.",
      },
    ],
  }),
  component: MeshPage,
});

function MeshPage() {
  const [messages, setMessages] = useState<MeshMessage[]>(initialMessages);
  const [draft, setDraft] = useState("");

  const send = (sos = false) => {
    const body = sos ? "SOS — need immediate assistance at my location." : draft.trim();
    if (!body) return;
    setMessages((m) => [
      ...m,
      {
        id: crypto.randomUUID(),
        author: "You",
        body,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        self: true,
        sos,
        hops: 0,
      },
    ]);
    setDraft("");
  };

  return (
    <AppShell>
      <div className="panel flex items-center justify-between p-4">
        <div>
          <h1 className="text-lg font-bold">Local mesh channel</h1>
          <p className="label-mono flex items-center gap-1.5 text-muted-foreground">
            <Users className="h-3.5 w-3.5" /> 6 peers · 250 m radius
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => send(true)}>
          <PhoneCall className="h-4 w-4" /> Voice
        </Button>
      </div>

      <div className="mt-3 flex items-center gap-2 rounded-lg border border-accent/30 bg-accent/10 px-3 py-2 text-xs text-accent">
        <Lock className="h-3.5 w-3.5 shrink-0" />
        Messages are sealed on your device. Relay nodes forward ciphertext only.
      </div>

      <div className="mt-4 space-y-3">
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.self ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[82%] rounded-lg border px-3.5 py-2.5 ${
                m.sos
                  ? "border-danger/50 bg-danger/15"
                  : m.self
                    ? "border-primary/40 bg-primary/12"
                    : "border-border bg-card/80"
              }`}
            >
              <p className="label-mono flex items-center gap-1.5 text-muted-foreground">
                {m.sos && <Siren className="h-3 w-3 text-danger" />}
                {m.author} · {m.time}
                {!m.self && (
                  <span className="inline-flex items-center gap-1">
                    <Radio className="h-3 w-3" />
                    {m.hops}
                  </span>
                )}
              </p>
              <p className="mt-1 text-sm leading-relaxed">{m.body}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="fixed inset-x-0 bottom-[68px] z-20 border-t border-border/70 bg-background/95 px-4 py-3 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center gap-2">
          <Button
            variant="destructive"
            size="icon"
            onClick={() => send(true)}
            aria-label="Broadcast SOS"
          >
            <Siren className="h-4 w-4" />
          </Button>
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
            placeholder="Encrypted message to nearby devices…"
          />
          <Button size="icon" onClick={() => send()} aria-label="Send">
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <div className="h-16" />
    </AppShell>
  );
}