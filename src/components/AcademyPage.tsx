import { useEffect, useState } from "react";
import type { LucideIcon } from "lucide-react";
import { BookOpen, ChartCandlestick, ChartLine, Mail, Music2, Shapes, ShoppingCart, TriangleAlert, Trophy, ZoomIn } from "lucide-react";
import { Youtube } from "./BrandIcons";
import { AcademyDemoForm } from "./AcademyDemoForm";
import { TIKTOK_URL, WICKMASTERS_CHECKOUT_URL, YOUTUBE_URL } from "./utils/links";

// Wick Masters is neutral education content: no call to use the UnleakTrade
// app inside this page's Wick Masters blocks, no promise of gains, no
// performance figures (issue #49).
//
// Text that sits directly over the WarpField carries `scrim` (dark backing)
// and `legible` (text shadow), like every other page. Everything else sits on
// a glass-card.

// `demo: true` marks the parts that come with the free demo download.
// Descriptions stay factual about what each part teaches: no promise of gains.
const levels: { label: string; icon: LucideIcon; topic: string; description: string; demo?: boolean }[] = [
  {
    label: "Start Here",
    icon: BookOpen,
    topic: "How the guide works",
    description:
      "How Wick Masters is organised, how each level is laid out and how to use the cheat sheets. Read it first: it sets up the vocabulary the rest of the guide builds on.",
    demo: true,
  },
  {
    label: "Level 0",
    icon: ChartCandlestick,
    topic: "Candlestick basics",
    description:
      "What a single candle tells you: the open, close, high and low of a period, the body and the wicks, and why the colour alone says very little. By the end you can read any candle on any chart.",
    demo: true,
  },
  {
    label: "Level 1",
    icon: Shapes,
    topic: "Reading single candles",
    description:
      "Learn how the body and wicks reflect the balance between buyers and sellers, and why a candle on its own is never a signal.",
    demo: true,
  },
  {
    label: "Levels 2 to 10",
    icon: ChartLine,
    topic: "Chart patterns, supply and demand, volume, timeframes, setups and risk",
    description:
      "One topic per level, each building on the one before: patterns made of several candles, the zones where price tends to react, what volume adds, reading more than one timeframe, putting a setup together and sizing risk before anything else.",
  },
  {
    label: "Boss Level",
    icon: Trophy,
    topic: "Putting it all together",
    description:
      "A full chart read from scratch, step by step, using every skill from the earlier levels. It is practice in reading a chart, not a trading strategy.",
  },
];

export const RISK_NOTICE =
  "Educational only. Not financial advice. Crypto-assets are volatile and you can lose all the money you put in. Wick Masters does not recommend any asset, exchange or trading venue.";

const sheetPreview = "/academy/wickmasters-cheatsheet-01.webp";

function SectionHeader({ title, intro }: { title: string; intro?: string }) {
  return (
    <div className="scrim academy-balance text-center space-y-4 mb-12">
      <h2 className="legible text-3xl lg:text-4xl tracking-tight">{title}</h2>
      {intro && (
        <p className="legible text-white/80 text-lg leading-relaxed max-w-2xl mx-auto">{intro}</p>
      )}
    </div>
  );
}

export function AcademyPage() {
  const [demoOpen, setDemoOpen] = useState(false);

  useEffect(() => {
    window.gtag?.("event", "academy_view");
  }, []);

  return (
    <div className="academy-page min-h-screen text-white">
      <section id="cheat-sheet" className="academy-offer relative px-6 lg:px-8">
        <div className="academy-sheet max-w-5xl mx-auto glass-card border border-white/10 rounded-3xl">
          <div>
            <p className="text-white/70 text-sm mb-2">UnleakTrade Academy · Wick Masters</p>
            <h1 className="text-3xl lg:text-5xl tracking-tight leading-tight">
              Get the free{" "}
              <span className="bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">
                Candlestick Cheat Sheet
              </span>
            </h1>
            <p className="text-white/80 mt-2">
              9 candle shapes. One illustrated reference. Plus Levels 0 and 1 of Wick Masters.
            </p>
          </div>
          <a
            href={sheetPreview}
            target="_blank"
            rel="noopener noreferrer"
            className="academy-sheet-preview text-cyan-400 text-sm"
          >
            <img
              src={sheetPreview}
              width={640}
              height={905}
              alt="Wick Masters cheat sheet 1 shows nine single candles in context, including the hammer, doji and shooting star"
            />
            <span className="inline-flex items-center gap-2">
              <ZoomIn className="w-4 h-4" aria-hidden="true" />
              Enlarge preview<span className="sr-only"> (opens in a new tab)</span>
            </span>
          </a>
          <div className="min-w-0">
            <p className="text-white/80 text-sm mb-3">
              We’ll email you a link to the free PDF. Find the cheat sheet on page 19.
            </p>
            <button
              type="button"
              aria-expanded={demoOpen}
              aria-controls="academy-demo-panel"
              onClick={() => setDemoOpen((open) => !open)}
              className={demoOpen ? "text-white/80 text-sm underline" : "academy-primary rounded-lg text-white"}
            >
              {demoOpen ? "Close form" : (
                <>
                  <Mail className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                  Send me the free cheat sheet
                </>
              )}
            </button>
            <div id="academy-demo-panel" hidden={!demoOpen} className="mt-4">
              {demoOpen && <AcademyDemoForm />}
            </div>
          </div>
        </div>
      </section>

      <section className="relative px-6 lg:px-8">
        <div className="max-w-5xl mx-auto">
          <div className="academy-card glass-card border border-white/10 rounded-3xl p-6 md:p-12">
            <img
              src="/academy/wickmasters-cover.webp"
              width={480}
              height={678}
              loading="lazy"
              decoding="async"
              alt="Wick Masters cover: the arcade guide to reading crypto charts, by UnleakTrade Academy"
              className="academy-cover"
            />
            <div className="academy-body flex-1 min-w-0">
              <h2 className="text-white text-3xl lg:text-4xl tracking-tight mb-4">Wick Masters full guide</h2>
              <p className="text-white/80 text-lg leading-relaxed">
                Explore all 11 levels, the Boss Level and 10 cheat sheets. Learn how to read chart patterns,
                supply and demand, volume, timeframes, setups and risk.
              </p>
              <a
                href={WICKMASTERS_CHECKOUT_URL}
                className="inline-flex items-center gap-2 px-6 py-3 mt-6 rounded-lg border border-white/20 bg-white/5 text-white/90 hover:bg-white/10 transition-colors"
              >
                <ShoppingCart className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                Get the full guide
              </a>
              <p className="text-white/70 text-sm mt-4">
                One-time purchase through Stripe. We’ll email you the download links.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* What's inside: the home page "Built for serious traders" step cards,
          with the ValueProps icon tile. Hierarchy per card: Free PDF badge,
          then the level as an eyebrow, then the title, then the paragraph.
          No hover state, so nothing reads as clickable. */}
      <section className="relative py-20 px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <SectionHeader
            title="What's inside the guide"
            intro="The levels in reading order and what each one teaches. The free PDF includes Start Here and Levels 0 and 1."
          />
          <ol className="space-y-6">
            {levels.map((level, i) => (
              <li key={level.label} className="academy-level flex flex-col sm:flex-row items-start rounded-2xl border border-white/10 glass-card">
                <div className="flex-shrink-0 h-12 w-12 rounded-xl bg-gradient-to-br from-purple-600/20 to-cyan-400/20 flex items-center justify-center">
                  <level.icon className={`w-6 h-6 ${i % 2 ? "text-cyan-400" : "text-purple-400"}`} aria-hidden="true" />
                </div>
                <div className="flex-1 min-w-0">
                  {level.demo && (
                    <span className="inline-flex items-center px-3 py-1 mb-3 rounded-full bg-gradient-to-r from-purple-500/20 to-cyan-400/20 border border-white/10 text-xs">
                      <span className="bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">Free PDF</span>
                    </span>
                  )}
                  <p className={`text-sm uppercase tracking-wide mb-2 ${i % 2 ? "text-cyan-400" : "text-purple-400"}`}>{level.label}</p>
                  <h3 className="text-xl mb-3 tracking-tight">{level.topic}</h3>
                  <p className="text-white/70 leading-relaxed">{level.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="relative py-20 px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <SectionHeader title="Peek inside" intro="The hammer pattern card from Level 1 of the free PDF." />
          <img
            className="academy-pattern mx-auto rounded-2xl border border-white/10"
            src="/academy/wickmasters-pattern-card.webp"
            width={640}
            height={905}
            loading="lazy"
            decoding="async"
            alt="Wick Masters pattern card showing a hammer candle after a fall, with its features, context and common traps"
          />
        </div>
      </section>

      {/* Watch the shorts */}
      <section className="relative py-20 px-6 lg:px-8">
        <div className="max-w-3xl mx-auto">
          <SectionHeader
            title="Watch the shorts"
            intro="New Wick Masters shorts every Monday, Wednesday and Friday."
          />
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <a
              href={TIKTOK_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-white/10 glass-card text-purple-300 hover:border-white/20 transition-colors"
            >
              <Music2 className="w-5 h-5" />
              TikTok
            </a>
            <a
              href={YOUTUBE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-white/10 glass-card text-purple-300 hover:border-white/20 transition-colors"
            >
              <Youtube className="w-5 h-5" />
              YouTube
            </a>
          </div>
        </div>
      </section>

      {/* Risk notice: required on the page, not only in the footer. */}
      <section className="relative py-20 px-6 lg:px-8 pb-32">
        <div className="max-w-3xl mx-auto">
          <aside aria-label="Risk notice" className="glass-card border border-white/20 rounded-2xl p-8">
            <div className="flex items-center gap-4 mb-4">
              <div className="flex-shrink-0 h-12 w-12 rounded-xl bg-gradient-to-br from-purple-600/20 to-cyan-400/20 flex items-center justify-center">
                <TriangleAlert className="w-6 h-6 text-purple-400" aria-hidden="true" />
              </div>
              <h2 className="text-2xl tracking-tight">Risk notice</h2>
            </div>
            <p className="text-white/80 leading-relaxed">{RISK_NOTICE}</p>
          </aside>
        </div>
      </section>
    </div>
  );
}
