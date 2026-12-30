"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, Check } from "lucide-react";

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
  }

  if (subscribed) {
    return (
      <p className="flex items-start gap-2.5 rounded-2xl border border-line bg-white px-4 py-3.5 text-sm leading-relaxed text-ink-soft">
        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-volt">
          <Check size={12} strokeWidth={3} />
        </span>
        <span>
          You&apos;re on the list — see you in the studio.
          <span className="mt-0.5 block text-xs text-muted">Demo only: no email was stored or sent.</span>
        </span>
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4">
      <label htmlFor="newsletter-email" className="sr-only">
        Email address
      </label>
      <div className="flex items-center gap-2 rounded-full border border-line-strong bg-white p-1.5 pl-4 transition focus-within:border-ink">
        <input
          id="newsletter-email"
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Email address"
          autoComplete="email"
          className="h-9 min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted"
        />
        <button
          type="submit"
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-ink px-4 text-xs font-semibold text-white transition hover:bg-ink-soft active:scale-[0.98]"
        >
          Notify me
          <ArrowRight size={13} />
        </button>
      </div>
      <p className="mt-2.5 text-xs leading-relaxed text-muted">
        Early access to drops, restocks and new customization parts. Demo form — nothing is sent or stored.
      </p>
    </form>
  );
}
