"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, MapPin, Package, Send, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { API_BASE_URL } from "@/constants/app";
import { conditionLabel, formatPrice } from "@/lib/marketplace";
import { cn } from "@/lib/utils";
import type { ApiResponse, Listing } from "@/types";

interface ChatMessage {
  id: number;
  role: "user" | "assistant";
  text: string;
  listings?: Listing[];
}

const SUGGESTED_PROMPTS = [
  "Used iPhone under 30,000 BDT in Dhaka",
  "Show me affordable laptops for students",
  "Furniture for a small apartment",
  "What can I sell on Bechedaw?",
];

const WELCOME: ChatMessage = {
  id: 0,
  role: "assistant",
  text: "Hi! I'm the Bechedaw assistant. Tell me what you're looking for — a product, your budget, or your city — and I'll find verified pre-owned deals for you.",
};

export function BechedawAssistant() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const idRef = useRef(1);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, sending, open]);

  useEffect(() => {
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onEscape);
    return () => document.removeEventListener("keydown", onEscape);
  }, []);

  const sendMessage = async (raw: string) => {
    const message = raw.trim();
    if (!message || sending) return;
    setInput("");
    setMessages((prev) => [...prev, { id: idRef.current++, role: "user", text: message }]);
    setSending(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/ai/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      const json = (await res.json().catch(() => null)) as ApiResponse<{
        reply?: string;
        listings?: Listing[];
      }> | null;
      if (!res.ok || !json?.data) {
        throw new Error(json?.message || "Assistant unavailable");
      }
      setMessages((prev) => [
        ...prev,
        {
          id: idRef.current++,
          role: "assistant",
          text:
            json.data?.reply ||
            "Here's what I found for you. Tap a listing to see full details.",
          listings: Array.isArray(json.data?.listings) ? json.data.listings : [],
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: idRef.current++,
          role: "assistant",
          text: "Sorry, I couldn't reach the assistant just now. You can browse all verified listings instead — or try asking me again in a moment.",
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void sendMessage(input);
  };

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.section
            key="assistant-panel"
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.97 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            aria-label="Bechedaw AI shopping assistant"
            className="fixed bottom-24 right-4 z-50 flex h-[min(34rem,calc(100dvh-8rem))] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl sm:right-6"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 bg-gradient-to-r from-violet-700 to-violet-600 px-4 py-3.5 text-white">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20">
                  <Sparkles className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-semibold leading-tight">Bechedaw Assistant</p>
                  <p className="text-xs text-white/80">AI shopping help · always on</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close assistant"
                className="flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-white/20"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto bg-muted/40 px-3.5 py-4">
              {messages.map((msg) => (
                <div key={msg.id} className={cn("flex", msg.role === "user" ? "justify-end" : "justify-start")}>
                  <div className="max-w-[88%]">
                    <div
                      className={cn(
                        "rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-xs",
                        msg.role === "user"
                          ? "rounded-br-md bg-primary text-primary-foreground"
                          : "rounded-bl-md border border-border bg-card text-card-foreground"
                      )}
                    >
                      {msg.text}
                    </div>
                    {msg.listings && msg.listings.length > 0 && (
                      <div className="mt-2 space-y-2">
                        {msg.listings.map((listing) => (
                          <Link
                            key={listing._id}
                            href={`/listings/${listing._id}`}
                            onClick={() => setOpen(false)}
                            className="flex gap-3 rounded-xl border border-border bg-card p-2.5 shadow-xs transition-colors hover:border-primary/50 hover:bg-accent/40"
                          >
                            {listing.images?.[0] ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={listing.images[0]}
                                alt={listing.title}
                                className="h-16 w-16 shrink-0 rounded-lg object-cover"
                              />
                            ) : (
                              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                                <Package className="h-6 w-6" />
                              </span>
                            )}
                            <span className="min-w-0">
                              <span className="line-clamp-2 text-sm font-semibold text-foreground">
                                {listing.title}
                              </span>
                              <span className="mt-0.5 block text-sm font-bold text-primary">
                                {formatPrice(listing.price)}
                                <span className="ml-2 text-xs font-medium text-muted-foreground">
                                  {conditionLabel(listing.condition)}
                                </span>
                              </span>
                              <span className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                                <MapPin className="h-3 w-3 shrink-0" />
                                <span className="truncate">{listing.location}</span>
                              </span>
                            </span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {sending && (
                <div className="flex justify-start">
                  <div className="flex items-center gap-2 rounded-2xl rounded-bl-md border border-border bg-card px-3.5 py-2.5 text-sm text-muted-foreground shadow-xs">
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                    Searching verified listings…
                  </div>
                </div>
              )}

              {messages.length === 1 && !sending && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {SUGGESTED_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void sendMessage(prompt)}
                      className="rounded-full border border-primary/30 bg-card px-3 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-accent"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Composer */}
            <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-border bg-card p-3">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask for a product, budget, city…"
                aria-label="Message the Bechedaw assistant"
                disabled={sending}
                className="rounded-full bg-muted/50"
              />
              <Button
                type="submit"
                size="icon"
                disabled={sending || !input.trim()}
                aria-label="Send message"
                className="shrink-0 rounded-full"
              >
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </Button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? "Close AI assistant" : "Open AI shopping assistant"}
        aria-expanded={open}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="fixed bottom-5 right-4 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-violet-600 text-white shadow-xl transition-shadow hover:shadow-2xl sm:right-6"
      >
        {open ? <X className="h-6 w-6" /> : <Sparkles className="h-6 w-6" />}
        {!open && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-[9px] font-bold text-amber-950">
            AI
          </span>
        )}
      </motion.button>
    </>
  );
}
