import { useEffect, useState } from "react";
import { contacts, peers, type Contact, type MeshMessage } from "@/lib/mesh-data";

const CONTACTS_KEY = "raven.chat-contacts";
const THREADS_KEY = "raven.chat-threads";

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage full or unavailable — keep in-memory state
  }
}

/**
 * Chat contacts merged with any user-started chats, newest first.
 * Persisted so chats survive navigation and reloads.
 */
export function useChatContacts() {
  const [chatContacts, setChatContacts] = useState<Contact[]>(() =>
    readJson(CONTACTS_KEY, contacts),
  );

  useEffect(() => {
    writeJson(CONTACTS_KEY, chatContacts);
  }, [chatContacts]);

  return [chatContacts, setChatContacts] as const;
}

/**
 * Messages per thread, persisted so nothing is lost when leaving a chat.
 * Keyed by contact id; seeds fall back to the built-in demo threads.
 */
export function useChatThreads() {
  const [threads, setThreads] = useState<Record<string, MeshMessage[]>>(() =>
    readJson(THREADS_KEY, {}),
  );

  useEffect(() => {
    writeJson(THREADS_KEY, threads);
  }, [threads]);

  const appendMessage = (contactId: string, message: MeshMessage) => {
    setThreads((current) => ({
      ...current,
      [contactId]: [...(current[contactId] ?? []), message],
    }));
  };

  return { threads, appendMessage } as const;
}

export function peerToContact(peer: (typeof peers)[number]): Contact {
  return {
    id: `peer-${peer.id}`,
    name: peer.name,
    relation: peer.role,
    hops: peer.hops,
    online: true,
    last: "New encrypted conversation",
  };
}
