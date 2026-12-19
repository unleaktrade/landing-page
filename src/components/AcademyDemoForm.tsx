import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useLocation } from "react-router";
import { MailCheck, Send } from "lucide-react";
import { campaignParams } from "./utils/academy";
import { isValidEmail } from "./utils/validation";
import { TELEGRAM_URL, TURNSTILE_SITE_KEY, WICKMASTERS_DEMO_WEBHOOK_URL } from "./utils/links";
import { loadTurnstile } from "./utils/turnstile";
import type { TurnstileApi } from "./utils/turnstile";

type Status = "idle" | "sending" | "submitted" | "error";

// Free demo request: the email goes to an Airtable webhook, which logs it in
// the Orders table and emails the download link. Airtable sends no CORS
// headers we can rely on, so the POST is a `no-cors` simple request with a
// form-urlencoded body (a safelisted content type Airtable accepts; it rejects
// text/plain, and JSON would need a preflight): the response is opaque and
// only a network failure counts as an error. A Cloudflare Turnstile token rides along in the body and
// the automation verifies it server-side before doing anything, then dedupes
// and rate-limits on its side.
export function AcademyDemoForm() {
  const { search } = useLocation();
  const [email, setEmail] = useState("");
  // Honeypot: hidden from people and assistive tech, bots tend to fill it.
  const [website, setWebsite] = useState("");
  // Optional, unticked by default and separate from the download: the demo is
  // sent either way. Only people who tick it get follow-up emails. Never
  // pre-tick it: a pre-ticked box is not valid consent under GDPR (CJEU
  // Planet49, C-673/17) or French CPCE art. L.34-5 for email prospecting.
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [invalid, setInvalid] = useState(false);
  // Turnstile token: single use, valid for 5 minutes. Empty until the
  // (usually invisible) challenge passes.
  const [token, setToken] = useState("");
  const [waitingForCheck, setWaitingForCheck] = useState(false);
  const widgetRef = useRef<HTMLDivElement>(null);
  const turnstileRef = useRef<{ api: TurnstileApi; id?: string }>();

  useEffect(() => {
    let cancelled = false;
    loadTurnstile()
      .then((api) => {
        if (cancelled || !widgetRef.current) return;
        const id = api.render(widgetRef.current, {
          sitekey: TURNSTILE_SITE_KEY,
          action: "free-demo",
          theme: "dark",
          appearance: "interaction-only",
          callback: (t) => {
            setToken(t);
            setWaitingForCheck(false);
          },
          "expired-callback": () => setToken(""),
          "error-callback": () => setToken(""),
        });
        turnstileRef.current = { api, id };
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });
    return () => {
      cancelled = true;
      turnstileRef.current?.api.remove(turnstileRef.current.id);
      turnstileRef.current = undefined;
    };
  }, []);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const value = email.trim();
    if (!isValidEmail(value)) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    if (!token) {
      setWaitingForCheck(true);
      return;
    }
    setStatus("sending");
    const campaign = campaignParams(search);
    // Airtable expects source=academy regardless of the referring site.
    const referral = campaign.get("source");
    if (referral) campaign.set("referral_source", referral);
    try {
      await fetch(WICKMASTERS_DEMO_WEBHOOK_URL, {
        method: "POST",
        mode: "no-cors",
        // URLSearchParams sets Content-Type: application/x-www-form-urlencoded.
        body: new URLSearchParams({
          ...Object.fromEntries(campaign),
          email: value,
          website,
          source: "academy",
          token,
          marketing_consent: consent ? "yes" : "no",
        }),
      });
      setStatus("submitted");
    } catch {
      // The token may have been consumed: get a fresh one for the retry.
      setToken("");
      turnstileRef.current?.api.reset(turnstileRef.current.id);
      setStatus("error");
      return;
    }
    // The opaque response cannot confirm delivery. Only Airtable records a send.
    window.gtag?.("event", "academy_cheat_sheet_submit");
  };

  if (status === "submitted") {
    return (
      <div role="status" className="academy-demo-form flex items-start gap-3 rounded-lg border border-white/10 bg-white/5 p-4">
        <MailCheck className="w-5 h-5 flex-shrink-0 text-cyan-400" aria-hidden="true" />
        <div className="space-y-2">
          <p className="text-white/80 text-sm leading-relaxed">
            Free cheat sheet requested. Check your inbox for the PDF link from UnleakTrade Academy.
            It usually arrives within a minute.
          </p>
          {/* Same fallback as the full guide thank-you page. */}
          <p className="text-white/70 text-sm leading-relaxed">
            Nothing after 10 minutes? Look in your spam folder first. Still nothing? Message us on{" "}
            <a
              href={TELEGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-white transition-colors"
            >
              Telegram
            </a>{" "}
            with the email address you used and we will send you the link.
          </p>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="academy-demo-form">
      <label htmlFor="academy-demo-email" className="block text-white/80 text-sm mb-2">
        Email address for the free cheat sheet
      </label>
      <div className="academy-demo-row">
        <input
          id="academy-demo-email"
          autoFocus
          type="email"
          name="email"
          autoComplete="email"
          required
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={invalid}
          aria-describedby={invalid ? "academy-demo-error" : undefined}
          disabled={status === "sending"}
          className={`academy-demo-input rounded-lg border bg-white/5 text-white placeholder:text-white/30 ${
            invalid ? "border-red-500/50" : "border-white/20"
          }`}
        />
      </div>
      <div className="academy-consent">
        <input
          id="academy-demo-consent"
          type="checkbox"
          name="marketing_consent"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          disabled={status === "sending"}
        />
        <label htmlFor="academy-demo-consent" className="text-white/80 text-sm leading-relaxed">
          Yes, send me free chart-reading lessons and Wick Masters offers by email. Unsubscribe anytime.
        </label>
      </div>
      {/* After the consent box, so people read it before they submit. */}
      <button
        type="submit"
        disabled={status === "sending"}
        className="academy-primary academy-demo-submit rounded-lg text-white disabled:opacity-50"
      >
        <Send className="w-4 h-4 flex-shrink-0" />
        <span>{status === "sending" ? "Requesting your free cheat sheet..." : "Send me the free cheat sheet"}</span>
      </button>
      <div className="academy-hp" aria-hidden="true">
        <label htmlFor="academy-demo-website">Website</label>
        <input
          id="academy-demo-website"
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>
      <div ref={widgetRef} className="mt-2" />
      {invalid && (
        <p id="academy-demo-error" className="text-red-400 text-sm mt-2">
          Enter a valid email address.
        </p>
      )}
      {waitingForCheck && (
        <p role="status" className="text-white/70 text-sm mt-2">
          Checking that you are human. Submit again in a few seconds.
        </p>
      )}
      {status === "error" && (
        <p role="alert" className="text-red-400 text-sm mt-2">
          We could not request your free cheat sheet. Check your connection and try again, or message us on{" "}
          <a href={TELEGRAM_URL} target="_blank" rel="noopener noreferrer" className="underline">
            Telegram
          </a>
          .
        </p>
      )}
      <p className="text-white/60 text-xs mt-2">
        We’ll email you the free PDF link. You’ll only get lessons and offers if you tick the box.
      </p>
    </form>
  );
}
