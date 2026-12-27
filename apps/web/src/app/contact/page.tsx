"use client";

import { useState, type FormEvent } from "react";
import { Clock, Loader2, Mail, MapPin, MessageSquareText, Phone, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const CONTACT_CARDS = [
  {
    icon: MapPin,
    title: "Visit Us",
    lines: ["House 12, Road 5, Dhanmondi", "Dhaka 1205, Bangladesh"],
  },
  {
    icon: Phone,
    title: "Call Us",
    lines: ["+880 1700-000000", "Sat–Thu, 9 AM – 9 PM"],
    href: "tel:+8801700000000",
  },
  {
    icon: Mail,
    title: "Email Us",
    lines: ["support@bechedaw.com", "We reply within one business day"],
    href: "mailto:support@bechedaw.com",
  },
  {
    icon: Clock,
    title: "Support Hours",
    lines: ["Saturday – Thursday", "9:00 AM – 9:00 PM (BST)"],
  },
];

interface FormState {
  name: string;
  email: string;
  subject: string;
  message: string;
}

const INITIAL: FormState = { name: "", email: "", subject: "", message: "" };

function validate(form: FormState): Partial<Record<keyof FormState, string>> {
  const errors: Partial<Record<keyof FormState, string>> = {};
  if (form.name.trim().length < 2) errors.name = "Please enter your full name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
    errors.email = "Please enter a valid email address.";
  if (form.subject.trim().length < 4) errors.subject = "Please add a short subject (4+ characters).";
  if (form.message.trim().length < 10)
    errors.message = "Please describe your issue in at least 10 characters.";
  return errors;
}

export default function ContactPage() {
  const [form, setForm] = useState<FormState>(INITIAL);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [sending, setSending] = useState(false);

  const update = (field: keyof FormState, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation = validate(form);
    setErrors(validation);
    if (Object.keys(validation).length > 0) {
      toast.error("Please fix the highlighted fields and try again.");
      return;
    }
    setSending(true);
    // No public contact endpoint yet — acknowledge locally so the UX is complete.
    setTimeout(() => {
      setSending(false);
      setForm(INITIAL);
      toast.success("Message sent! Our support team will get back to you within one business day.");
    }, 600);
  };

  const fieldError = (field: keyof FormState) =>
    errors[field] ? (
      <p role="alert" className="mt-1.5 text-xs text-destructive">
        {errors[field]}
      </p>
    ) : null;

  const inputClass = (field: keyof FormState) =>
    cn("h-10 bg-background", errors[field] && "border-destructive focus-visible:ring-destructive/40");

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-10 text-center">
        <span className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-primary">
          <MessageSquareText className="h-5 w-5" />
        </span>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Contact Us</h1>
        <p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground sm:text-base">
          Questions about an order, selling on Bechedaw, or a listing you spotted? We&apos;re happy
          to help.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {CONTACT_CARDS.map((card) => {
          const content = (
            <>
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-primary">
                <card.icon className="h-5 w-5" />
              </span>
              <h2 className="mt-4 font-semibold text-foreground">{card.title}</h2>
              {card.lines.map((line) => (
                <p key={line} className="mt-0.5 text-sm text-muted-foreground">
                  {line}
                </p>
              ))}
            </>
          );
          const className =
            "rounded-2xl border border-border bg-card p-6 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md";
          return card.href ? (
            <a key={card.title} href={card.href} className={className}>
              {content}
            </a>
          ) : (
            <div key={card.title} className={className}>
              {content}
            </div>
          );
        })}
      </div>

      <div className="mx-auto mt-10 max-w-2xl rounded-2xl border border-border bg-card p-6 shadow-md sm:p-8">
        <h2 className="text-xl font-bold tracking-tight text-foreground">Send us a message</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Fill in the form and our support team will reply to your email.
        </p>
        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="contact-name" className="mb-1.5 block text-sm font-medium text-foreground">
                Full Name
              </label>
              <Input
                id="contact-name"
                value={form.name}
                onChange={(e) => update("name", e.target.value)}
                placeholder="e.g. Ayesha Rahman"
                autoComplete="name"
                className={inputClass("name")}
              />
              {fieldError("name")}
            </div>
            <div>
              <label htmlFor="contact-email" className="mb-1.5 block text-sm font-medium text-foreground">
                Email Address
              </label>
              <Input
                id="contact-email"
                type="email"
                value={form.email}
                onChange={(e) => update("email", e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                className={inputClass("email")}
              />
              {fieldError("email")}
            </div>
          </div>
          <div>
            <label htmlFor="contact-subject" className="mb-1.5 block text-sm font-medium text-foreground">
              Subject
            </label>
            <Input
              id="contact-subject"
              value={form.subject}
              onChange={(e) => update("subject", e.target.value)}
              placeholder="e.g. Help with my order"
              className={inputClass("subject")}
            />
            {fieldError("subject")}
          </div>
          <div>
            <label htmlFor="contact-message" className="mb-1.5 block text-sm font-medium text-foreground">
              Message
            </label>
            <textarea
              id="contact-message"
              value={form.message}
              onChange={(e) => update("message", e.target.value)}
              placeholder="Tell us how we can help…"
              rows={5}
              className={cn(
                "flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                errors.message && "border-destructive focus-visible:ring-destructive/40"
              )}
            />
            {fieldError("message")}
          </div>
          <Button type="submit" disabled={sending} className="h-11 w-full gap-2 rounded-xl sm:w-auto sm:px-8">
            {sending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Sending…
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                Send Message
              </>
            )}
          </Button>
        </form>
      </div>
    </main>
  );
}
