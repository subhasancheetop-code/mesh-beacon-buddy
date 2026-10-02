import { SyncButton } from "@/components/SyncButton";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Lock, Send, Siren, Radio, PhoneCall, Users, ArrowLeft, Globe2, MessageSquarePlus, Search } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  initialMessages,
  contacts,
  personalThreads,
  peers,
  type MeshMessage,
} from "@/lib/mesh-data";
import { peerToContact, useChatContacts, useChatThreads } from "@/lib/chat-store";

export const Route = createFileRoute("/mesh")({
  head: () => ({
    meta: [
      { title: "Chats — Personal & Public Offline Messaging | RAVEN" },
      {
        name: "description",
        content:
          "Private encrypted chats with family and friends, plus a public locality channel — all hop by hop over Bluetooth mesh with no internet, WiFi or SIM.",
      },
      { property: "og:title", content: "Chats — Personal & Public Offline Messaging" },
      {
        property: "og:description",
        content: "Encrypted personal chats and a public neighbourhood channel, fully offline.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ChatsPage,
});

function ChatsPage() {
  return (
    <AppShell>
      <SyncButton />
      <div className="panel flex items-center justify-between p-4">
        <div>
          <h1 className="text-lg font-bold">Chats</h1>
          <p className="label-mono flex items-center gap-1.5 text-muted-foreground">
            <Users className="h-3.5 w-3.5" /> 6 peers · 250 m radius
          </p>
        </div>
        <Button variant="secondary" size="sm">
          <PhoneCall className="h-4 w-4" /> Voice
        </Button>
      </div>

      <div className="mt-3 flex items-center gap-2 rounded-lg border border-accent/30 bg-accent/10 px-3 py-2 text-xs text-accent">
        <Lock className="h-3.5 w-3.5 shrink-0" />
        Messages are sealed on your device. Relay nodes forward ciphertext only.
      </div>

      <Tabs defaultValue="personal" className="mt-4">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="personal">Personal</TabsTrigger>
          <TabsTrigger value="public">Public</TabsTrigger>
        </TabsList>

        <TabsContent value="personal" className="mt-4">
          <PersonalChats />
        </TabsContent>

        <TabsContent value="public" className="mt-4">
          <div className="mb-3 flex items-center gap-2 text-xs text-muted-foreground">
            <Globe2 className="h-3.5 w-3.5 text-primary" />
            Locality channel — everyone within 250 m can read this.
          </div>
          <Thread seed={initialMessages} placeholder="Message your locality…" allowSos />
        </TabsContent>
      </Tabs>
      <div className="h-16" />
    </AppShell>
  );
}

function PersonalChats() {
  const [open, setOpen] = useState<string | null>(null);
  const [chatContacts, setChatContacts] = useChatContacts();
  const { threads, appendMessage } = useChatThreads();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [search, setSearch] = useState("");
  const active = chatContacts.find((c) => c.id === open);
  const availablePeople = peers.filter(
    (peer) =>
      !chatContacts.some((contact) => contact.name === peer.name) &&
      peer.name.toLowerCase().includes(search.trim().toLowerCase()),
  );

  const startChat = (peer: (typeof peers)[number]) => {
    const next = peerToContact(peer);
    // New chats go to the top of the list and are persisted.
    setChatContacts((current) => [next, ...current]);
    setOpen(next.id);
    setPickerOpen(false);
    setSearch("");
  };

  if (active) {
    return (
      <div>
        <button
          onClick={() => setOpen(null)}
          className="mb-3 flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> All personal chats
        </button>
        <div className="panel mb-3 flex items-center justify-between p-3">
          <div>
            <p className="text-sm font-semibold">{active.name}</p>
            <p className="label-mono text-muted-foreground">
              {active.relation} · {active.hops} hop{active.hops > 1 ? "s" : ""} ·{" "}
              {active.online ? "reachable" : "out of mesh"}
            </p>
          </div>
          <Button variant="secondary" size="sm">
            <PhoneCall className="h-4 w-4" /> Call
          </Button>
        </div>
        <Thread
          key={active.id}
          seed={[...(personalThreads[active.id] ?? []), ...(threads[active.id] ?? [])]}
          placeholder={`Encrypted message to ${active.name}…`}
          onSend={(message) => appendMessage(active.id, message)}
        />
      </div>
    );
  }

  return (
    <>
      <ul className="panel divide-y divide-border/70 p-1">
      {chatContacts.map((c) => (
        <li key={c.id}>
          <button
            onClick={() => setOpen(c.id)}
            className="flex w-full items-center justify-between gap-3 rounded-md px-3 py-3 text-left transition-colors hover:bg-secondary/40"
          >
            <span className="flex items-center gap-3">
              <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-primary/15 font-display text-sm font-bold text-primary ring-1 ring-primary/30">
                {c.name[0]}
                <span
                  className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-background ${
                    c.online ? "bg-safe" : "bg-muted-foreground/50"
                  }`}
                />
              </span>
              <span>
                <span className="block text-sm font-medium">{c.name}</span>
                <span className="block max-w-[46vw] truncate text-xs text-muted-foreground">
                  {c.last}
                </span>
              </span>
            </span>
            {c.unread ? (
              <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">
                {c.unread}
              </span>
            ) : (
              <span className="label-mono text-muted-foreground">{c.hops} hop</span>
            )}
          </button>
        </li>
      ))}
      </ul>

      <Button
        size="icon"
        aria-label="Start a new chat"
        title="Start a new chat"
        onClick={() => setPickerOpen(true)}
        className="fixed bottom-24 right-5 z-20 h-14 w-14 rounded-full shadow-lg sm:right-[max(1.25rem,calc((100vw-48rem)/2+1.25rem))]"
      >
        <MessageSquarePlus className="h-6 w-6" />
      </Button>

      <Sheet open={pickerOpen} onOpenChange={setPickerOpen}>
        <SheetContent side="bottom" className="mx-auto max-h-[75vh] max-w-3xl rounded-t-xl">
          <SheetHeader className="text-left">
            <SheetTitle>New chat</SheetTitle>
            <SheetDescription>People currently reachable through your Bluetooth mesh.</SheetDescription>
          </SheetHeader>
          <div className="relative mt-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search people"
              className="pl-9"
              autoFocus
            />
          </div>
          <div className="invisible-scrollbar mt-3 max-h-[48vh] space-y-1 overflow-y-auto pb-4">
            {availablePeople.map((peer) => (
              <Button
                key={peer.id}
                variant="ghost"
                onClick={() => startChat(peer)}
                className="h-auto w-full justify-start gap-3 px-2 py-3 text-left"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/15 font-display font-bold text-primary ring-1 ring-primary/30">
                  {peer.name[0]}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{peer.name}</span>
                  <span className="label-mono block text-muted-foreground">
                    {peer.role} · {peer.hops} hop{peer.hops > 1 ? "s" : ""} · {peer.distance} m
                  </span>
                </span>
              </Button>
            ))}
            {availablePeople.length === 0 && (
              <p className="py-8 text-center text-sm text-muted-foreground">No more reachable people found.</p>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

function Thread({
  seed,
  placeholder,
  allowSos = false,
  onSend,
}: {
  seed: MeshMessage[];
  placeholder: string;
  allowSos?: boolean;
  onSend?: (message: MeshMessage) => void;
}) {
  const [localMessages, setLocalMessages] = useState<MeshMessage[]>(seed);
  const [draft, setDraft] = useState("");
  const messages = onSend ? seed : localMessages;

  const send = (sos = false) => {
    const body = sos ? "SOS — need immediate assistance at my location." : draft.trim();
    if (!body) return;
    const message: MeshMessage = {
      id: crypto.randomUUID(),
      author: "You",
      body,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      self: true,
      sos,
      hops: 0,
    };
    if (onSend) {
      onSend(message);
    } else {
      setLocalMessages((m) => [...m, message]);
    }
    setDraft("");
  };

  return (
    <>
      <div className="space-y-3">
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
          {allowSos && (
            <Button
              variant="destructive"
              size="icon"
              onClick={() => send(true)}
              aria-label="Broadcast SOS"
            >
              <Siren className="h-4 w-4" />
            </Button>
          )}
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
            placeholder={placeholder}
          />
          <Button size="icon" onClick={() => send()} aria-label="Send">
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </>
  );
}
