import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Bot, Send, ShieldAlert, Sparkles } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/assistant")({
  head: () => ({
    meta: [
      { title: "Aid AI — Offline Emergency & Medical Assistant | BeaconMesh" },
      {
        name: "description",
        content:
          "An on-device assistant that answers emergency and medical questions only: first aid, triage, evacuation and survival guidance without any network.",
      },
      { property: "og:title", content: "Aid AI — Emergency & Medical Assistant" },
      {
        property: "og:description",
        content: "On-device first aid, triage and evacuation guidance. Emergency topics only.",
      },
    ],
  }),
  component: AssistantPage,
});

type Turn = { id: string; role: "user" | "ai"; text: string; refused?: boolean };

const suggestions = [
  "How do I stop heavy bleeding?",
  "Someone is not breathing — what now?",
  "How to purify water without fuel?",
  "Signs of shock and what to do",
];

const EMERGENCY_WORDS =
  /bleed|breath|cpr|burn|fracture|wound|shock|water|fire|flood|injur|pain|rescue|evacuat|first aid|choking|snake|heat|hypotherm|medic|drug|dose|pregnan|baby|earthquake|smoke|trapped|fainted|seizure|allerg|poison/i;

const answers: { match: RegExp; text: string }[] = [
  {
    match: /bleed|wound|cut/i,
    text: "1. Press firmly on the wound with the cleanest cloth you have and do not lift it to check.\n2. Keep pressing for a full 10 minutes.\n3. Raise the limb above heart level if there is no suspected fracture.\n4. If blood soaks through, add another layer on top.\n5. If bleeding is spurting and will not stop, apply a tourniquet 5–7 cm above the wound and note the time.\n\nBroadcast an SOS with 'Medical' selected — a medic is 205 m from you.",
  },
  {
    match: /breath|cpr|unconscious|not breathing/i,
    text: "Check response and breathing for 10 seconds.\n1. If not breathing normally, start CPR now.\n2. Push hard and fast in the centre of the chest, 5–6 cm deep, about 2 pushes per second.\n3. Do not stop to check unless they move or breathe.\n4. Send someone to fetch help while you continue.\n\nI have pre-filled an SOS alert marked CARDIAC for you to send.",
  },
  {
    match: /water|drink|purif/i,
    text: "Safest options in order:\n1. Boil for 1 full minute at a rolling boil.\n2. No fuel? Add 2 drops of unscented household bleach per litre, wait 30 minutes.\n3. Filter cloudy water through tightly woven cloth first, then treat.\n4. Never drink flood water — Camp Alpha (780 m east) is distributing clean water.",
  },
  {
    match: /shock/i,
    text: "Signs of shock: pale clammy skin, fast weak pulse, rapid shallow breathing, confusion.\n1. Lay the person flat and raise their legs about 30 cm.\n2. Keep them warm with a blanket or jacket.\n3. Do not give food or drink.\n4. Monitor breathing and be ready to start CPR.",
  },
];

function reply(q: string): Turn {
  if (!EMERGENCY_WORDS.test(q)) {
    return {
      id: crypto.randomUUID(),
      role: "ai",
      refused: true,
      text: "I'm scoped to emergency and medical help only — first aid, triage, evacuation, shelter, water and rescue coordination. Ask me one of those and I'll answer instantly, offline.",
    };
  }
  const hit = answers.find((a) => a.match.test(q));
  return {
    id: crypto.randomUUID(),
    role: "ai",
    text:
      hit?.text ??
      "Stay where you are if the area is unstable. Keep the injured person still and warm, check breathing every minute, and broadcast an SOS with the type of help you need — every device within 250 m will receive it and relay it further.",
  };
}

function AssistantPage() {
  const [turns, setTurns] = useState<Turn[]>([
    {
      id: "intro",
      role: "ai",
      text: "Aid AI online, running on-device. I only answer emergency and medical questions. What is happening right now?",
    },
  ]);
  const [draft, setDraft] = useState("");

  const ask = (q: string) => {
    const text = q.trim();
    if (!text) return;
    setTurns((t) => [...t, { id: crypto.randomUUID(), role: "user", text }, reply(text)]);
    setDraft("");
  };

  return (
    <AppShell>
      <div className="panel flex items-center gap-3 p-4">
        <span className="flex h-10 w-10 items-center justify-center rounded-md bg-accent/15 text-accent ring-1 ring-accent/30">
          <Bot className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-lg font-bold">Aid AI</h1>
          <p className="label-mono text-muted-foreground">on-device · emergency scope only</p>
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {turns.map((t) => (
          <div key={t.id} className={`flex ${t.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[85%] whitespace-pre-line rounded-lg border px-3.5 py-2.5 text-sm leading-relaxed ${
                t.role === "user"
                  ? "border-primary/40 bg-primary/12"
                  : t.refused
                    ? "border-caution/40 bg-caution/10"
                    : "border-border bg-card/80"
              }`}
            >
              {t.role === "ai" && (
                <p className="label-mono mb-1 flex items-center gap-1.5 text-muted-foreground">
                  {t.refused ? (
                    <ShieldAlert className="h-3 w-3 text-caution" />
                  ) : (
                    <Sparkles className="h-3 w-3 text-accent" />
                  )}
                  aid ai
                </p>
              )}
              {t.text}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {suggestions.map((s) => (
          <button
            key={s}
            onClick={() => ask(s)}
            className="rounded-full border border-border bg-secondary/40 px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            {s}
          </button>
        ))}
      </div>

      <div className="fixed inset-x-0 bottom-[68px] z-20 border-t border-border/70 bg-background/95 px-4 py-3 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center gap-2">
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && ask(draft)}
            placeholder="Describe the emergency…"
          />
          <Button size="icon" onClick={() => ask(draft)} aria-label="Ask Aid AI">
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <div className="h-16" />
    </AppShell>
  );
}