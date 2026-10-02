import { useState } from "react";
import { toast } from "sonner";
import { CloudUpload, CloudOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { enqueue, flushOutbox, useSyncStatus } from "@/lib/sync";

/** Backs up chats and uploads waiting reports & SOS alerts to the cloud. */
export function SyncButton() {
  const { pending, online } = useSyncStatus();
  const [busy, setBusy] = useState(false);

  const sync = async () => {
    // Snapshot chats into the outbox so they get a cloud backup too.
    const contacts = localStorage.getItem("raven.chat-contacts");
    const threads = localStorage.getItem("raven.chat-threads");
    if (contacts || threads) {
      enqueue("chat_backups", {
        id: crypto.randomUUID(),
        payload: { contacts: JSON.parse(contacts ?? "[]"), threads: JSON.parse(threads ?? "{}") },
      });
    }
    if (!navigator.onLine) {
      toast("Saved on your phone", { description: "Everything will upload as soon as you're back online." });
      return;
    }
    setBusy(true);
    const { sent, failed } = await flushOutbox();
    setBusy(false);
    if (failed) toast.error(`${failed} item(s) couldn't upload`, { description: "They stay on your phone and will retry." });
    else toast.success("Everything is backed up", { description: `${sent} item(s) uploaded and cleared from this phone.` });
  };

  return (
    <section className="panel mt-4 flex items-center justify-between gap-3 p-4">
      <div className="flex items-center gap-3">
        {online ? <CloudUpload className="h-5 w-5 text-primary" /> : <CloudOff className="h-5 w-5 text-warning" />}
        <div>
          <p className="text-sm font-semibold">{online ? "Online" : "Offline — saving on this phone"}</p>
          <p className="text-xs text-muted-foreground">
            {pending ? `${pending} item(s) waiting to upload` : "Chats, reports and SOS are backed up"}
          </p>
        </div>
      </div>
      <Button onClick={() => void sync()} disabled={busy}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CloudUpload className="h-4 w-4" />} Sync
      </Button>
    </section>
  );
}
