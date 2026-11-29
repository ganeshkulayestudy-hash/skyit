"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { solutions } from "@/lib/solutions";

type State = { kind: "idle" } | { kind: "sending" } | { kind: "ok" } | { kind: "error"; message: string };

export function ContactForm({ defaultInterest = "" }: { defaultInterest?: string }) {
  const [state, setState] = useState<State>({ kind: "idle" });
  const [captcha, setCaptcha] = useState<{ token: string; img: string } | null>(null);

  const loadCaptcha = useCallback(async () => {
    try {
      const r = await fetch("/api/captcha", { cache: "no-store" });
      const j = await r.json();
      if (!r.ok) throw new Error();
      setCaptcha({ token: j.token, img: "data:image/svg+xml;utf8," + encodeURIComponent(j.svg) });
    } catch {
      setCaptcha(null);
    }
  }, []);
  useEffect(() => { void loadCaptcha(); }, [loadCaptcha]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setState({ kind: "sending" });
    const data = { ...Object.fromEntries(new FormData(form).entries()), captchaToken: captcha?.token ?? "" };
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) { void loadCaptcha(); (form.elements.namedItem("captchaAnswer") as HTMLInputElement | null)?.select?.(); throw new Error(json.error ?? "Something went wrong. Please try again."); }
      form.reset();
      void loadCaptcha();
      setState({ kind: "ok" });
    } catch (err) {
      setState({ kind: "error", message: err instanceof Error ? err.message : "Something went wrong." });
    }
  }

  if (state.kind === "ok") {
    return (
      <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-emerald-900">
        <h3 className="text-lg font-semibold">Thank you - we have your message.</h3>
        <p className="mt-2 text-sm">Our team will get back to you shortly.</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate={false}>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          Full name *
          <input name="name" required minLength={2} maxLength={100} autoComplete="name" className="field mt-1.5" />
        </label>
        <label className="block text-sm font-medium">
          Work email *
          <input name="email" type="email" required maxLength={200} autoComplete="email" className="field mt-1.5" />
        </label>
        <label className="block text-sm font-medium">
          Phone
          <input name="phone" type="tel" inputMode="tel" maxLength={20} autoComplete="tel" pattern="\+?[0-9\s\-()]{8,20}" title="Digits only, e.g. +91 98765 43210" placeholder="+91 98765 43210"
            onInput={(e) => { e.currentTarget.value = e.currentTarget.value.replace(/[^0-9+\-()\s]/g, ""); }} className="field mt-1.5" />
        </label>
        <label className="block text-sm font-medium">
          Company
          <input name="company" maxLength={120} autoComplete="organization" className="field mt-1.5" />
        </label>
      </div>
      <label className="block text-sm font-medium">
        I am interested in
        <select name="interest" defaultValue={defaultInterest} className="field mt-1.5">
          <option value="">General enquiry</option>
          {solutions.map((s) => (
            <option key={s.slug} value={s.name}>
              {s.name}
            </option>
          ))}
          <option value="Custom automation">Custom automation / something new</option>
        </select>
      </label>
      <label className="block text-sm font-medium">
        How can we help? *
        <textarea name="message" required minLength={10} maxLength={3000} rows={5} className="field mt-1.5" />
      </label>

      {/* Honeypot - hidden from people, bots fill it in */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="rounded-xl border border-line bg-white p-4">
        <p className="text-sm font-medium">Security check *</p>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          {captcha ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={captcha.img} alt="Security code: six digits" width={224} height={70} className="h-[70px] w-[224px] rounded-lg" />
          ) : (
            <div className="grid h-[70px] w-[224px] place-items-center rounded-lg bg-mist text-xs text-ink/60">Loading code...</div>
          )}
          <button type="button" onClick={() => void loadCaptcha()} className="text-sm font-medium text-brand hover:underline">
            New code
          </button>
        </div>
        <label className="mt-3 block text-sm font-medium">
          Type the 6 digits shown above
          <input name="captchaAnswer" required inputMode="numeric" pattern="[0-9 ]{6,8}" maxLength={8} autoComplete="off" className="field mt-1.5 block max-w-[14rem] tracking-[0.3em]" />
        </label>
      </div>

      {state.kind === "error" && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.message}
        </p>
      )}
      <button type="submit" disabled={state.kind === "sending"} className="btn-primary disabled:opacity-60">
        {state.kind === "sending" ? "Sending..." : "Send message"}
      </button>
    </form>
  );
}
