"use client";

import { useState } from "react";
import { ArrowRight, Check } from "lucide-react";

export default function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email.trim()) return;
    setSubmitted(true);
    setEmail("");
  };

  return (
    <form id="newsletter" onSubmit={onSubmit} className="mt-4 scroll-mt-28">
      <label htmlFor="newsletter-email" className="sr-only">
        Email address for AROUND dispatches
      </label>
      <div className="flex items-stretch border-b border-white/50 focus-within:border-paper">
        <input
          id="newsletter-email"
          type="email"
          required
          value={email}
          onChange={(event) => { setEmail(event.target.value); setSubmitted(false); }}
          placeholder="Email address"
          className="h-12 min-w-0 flex-1 bg-transparent font-ui text-[14px] text-paper placeholder:text-ash focus:outline-none"
        />
        <button
          type="submit"
          className="flex h-12 items-center gap-2 font-ui text-[12px] font-semibold uppercase tracking-[0.06em] text-paper transition-opacity hover:opacity-70"
          aria-label="Subscribe to dispatches"
        >
          {submitted ? "Subscribed" : "Join"} {submitted ? <Check size={16} strokeWidth={1.5} /> : <ArrowRight size={16} strokeWidth={1.5} />}
        </button>
      </div>
      <p className="mt-3 min-h-5 font-mono text-[12px] text-ash" role="status">
        {submitted ? "You are on the list. Dispatches from Milan, sparingly." : "Edition notes, drop dates, studio dispatches."}
      </p>
    </form>
  );
}
