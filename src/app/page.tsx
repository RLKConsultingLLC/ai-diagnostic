import MobileStartBar from './components/MobileStartBar';
import Link from "next/link";
import Image from "next/image";

export default function Home() {
  return (
    <div className="min-h-screen bg-offwhite">
      {/* Gradient Bar */}
      <div className="rlk-gradient-bar-thick" />

      {/* Header */}
      <header className="bg-white border-b border-light">
        <div className="mx-auto max-w-6xl px-6 py-5 flex items-center justify-between">
          <div className="flex flex-col gap-0.5">
            <div className="text-navy text-sm font-bold tracking-[0.3em] uppercase">
              RLK AI Diagnostic
            </div>
            <a
              href="https://rlkconsultingco.com"
              className="text-xs text-tertiary hover:text-navy transition-colors"
            >
              &larr; RLK Consulting
            </a>
          </div>
          <nav className="hidden md:flex items-center gap-8 text-sm text-secondary">
            <a href="#why-rlk" className="hover:text-navy transition-colors">
              Why RLK
            </a>
            <a href="#how-it-works" className="hover:text-navy transition-colors">
              How It Works
            </a>
            <a href="#what-you-get" className="hover:text-navy transition-colors">
              What You Get
            </a>
            <Link
              href="/assessment"
              className="bg-navy text-white px-5 py-2.5 text-sm font-semibold hover:bg-secondary transition-colors"
            >
              Start Diagnostic
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-white relative overflow-hidden">
        {/* Subtle background accent */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-navy/[0.02] to-transparent" />
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[800px] h-[800px] rounded-full bg-navy/[0.015] blur-3xl translate-y-1/2" />
        </div>

        <div className="relative mx-auto max-w-6xl px-6 py-10 md:py-32 lg:py-36">
          <div className="text-center max-w-4xl mx-auto">
            <p className="text-tertiary text-xs md:text-sm font-semibold tracking-[0.3em] uppercase mb-6">
              For leaders at every stage of AI, including none
            </p>
            <h1 className="text-4xl md:text-5xl lg:text-[3.5rem] leading-[1.1] font-bold text-navy tracking-tight mb-8">
              What is keeping AI out of your P&amp;L?
            </h1>
            <div className="mx-auto w-16 h-px bg-navy/20 mb-8" />
            <p className="text-lg md:text-xl text-foreground/70 leading-relaxed mb-4 max-w-2xl mx-auto">
              Pilots succeed. Pockets of productivity appear. The P&amp;L never
              moves. This diagnostic finds the structural reason in 22
              questions, whether you run fifty AI tools or none at all.
            </p>
            <p className="text-base text-foreground/55 leading-relaxed mb-8 md:mb-12 max-w-2xl mx-auto">
              Built on frameworks from a decade at McKinsey and Deloitte.
              Answering I don&apos;t know counts as a finding.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 items-center justify-center">
              <Link
                href="/assessment"
                className="inline-flex items-center bg-navy text-white px-10 py-4 text-base font-semibold hover:bg-secondary transition-colors shadow-sm"
              >
                Start Your Diagnostic
                <svg
                  className="ml-2.5 w-4 h-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M17 8l4 4m0 0l-4 4m4-4H3"
                  />
                </svg>
              </Link>
              <span className="text-sm text-tertiary">
                Free. About 8 minutes. No tools audit, no sales call.
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Diagonal Divider */}
      <div className="rlk-diagonal-divider" />

      {/* The Problem. navy section for visual contrast */}
      <section className="bg-navy text-white py-20 md:py-24">
        <div className="mx-auto max-w-6xl px-6">
          <div className="max-w-3xl mx-auto text-center mb-16">
            <p className="text-white/40 text-xs font-semibold tracking-[0.3em] uppercase mb-4">
              The Problem
            </p>
            <h2 className="text-2xl md:text-3xl text-white mb-6">
              AI keeps colliding with an org chart built for 1995.
            </h2>
            <p className="text-white/60 leading-relaxed">
              Approval chains still assume information is scarce. Governance
              still treats AI as an IT project. Finance still cannot see the
              return. The collision shows up as stalled pilots and a flat
              P&amp;L.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-px bg-white/10">
            {[
              { stat: "95%", text: "of enterprise AI pilots produce no measurable P&L return. (MIT NANDA, 2025)" },
              { stat: "4 of 33", text: "AI proofs-of-concept reach production. The rest die in review. (IDC, 2025)" },
              { stat: "13%", text: "of companies are actually ready to capture AI value. (Cisco AI Readiness Index, 2025)" },
            ].map((item) => (
              <div key={item.stat} className="bg-navy p-8">
                <div className="text-4xl md:text-5xl font-bold text-white/90 mb-3 tracking-tight">{item.stat}</div>
                <div className="w-8 h-0.5 bg-white/20 mb-4" />
                <p className="text-sm text-white/50 leading-relaxed">
                  {item.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* What You Get */}
      <section className="bg-white py-20 md:py-24">
        <div className="mx-auto max-w-6xl px-6">
          <div className="text-center mb-14">
            <p className="text-tertiary text-xs font-semibold tracking-widest uppercase mb-4">
              What You Receive
            </p>
            <h2 className="text-2xl md:text-3xl mb-3">
              A structural diagnosis, in the medical sense
            </h2>
            <p className="text-tertiary text-base max-w-2xl mx-auto">
              Five hidden dimensions decide whether AI money turns into
              enterprise value or evaporates. This measures all five.
            </p>
          </div>
          {/* Five dimensions. left accent bar cards */}
          <div className="grid md:grid-cols-5 gap-0 md:gap-px bg-light/50 border border-light overflow-hidden">
            {[
              { title: "Adoption Behavior", desc: "How employees actually use AI vs. how leadership thinks they do." },
              { title: "Authority Structure", desc: "Who controls AI decisions, and what AI agents are allowed to do." },
              { title: "Workflow Integration", desc: "Whether AI is embedded in work or bolted onto it." },
              { title: "Decision Velocity", desc: "How fast your organization moves from insight to action." },
              { title: "Economic Translation", desc: "Whether AI value shows up in financial statements or vanishes." },
            ].map((dim, i) => (
              <div key={dim.title} className="bg-white p-6">
                <div className="text-[10px] font-bold text-navy/30 tracking-widest uppercase mb-2">0{i + 1}</div>
                <h3 className="text-sm font-bold text-navy mb-2">{dim.title}</h3>
                <p className="text-xs text-foreground/60 leading-relaxed">{dim.desc}</p>
              </div>
            ))}
          </div>

          {/* Three deliverables. McKinsey-style accent bar cards */}
          <div className="mt-16 grid md:grid-cols-3 gap-8">
            {[
              { title: "Behavioral Diagnosis", text: "22 adaptive questions about how your organization actually behaves. That is where value appears or disappears." },
              { title: "Financial Quantification", text: "The dollar value you are leaving on the table, from an independent economic model. Numbers your CFO can argue with." },
              { title: "Board-Ready Report", text: "A nine-section interactive briefing, enriched with public intelligence on your company, ending in a 90-day plan with named owners." },
            ].map((item) => (
              <div key={item.title} className="bg-offwhite border border-light p-8">
                <h3 className="text-lg font-semibold mb-3">{item.title}</h3>
                <p className="text-foreground/70 text-sm leading-relaxed">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Diagonal Divider */}
      <div className="rlk-diagonal-divider-reverse" />

      {/* Why RLK */}
      <section id="why-rlk" className="bg-offwhite py-20 md:py-24">
        <div className="mx-auto max-w-6xl px-6">
          <div className="grid md:grid-cols-2 gap-16 items-start">
            <div>
              <p className="text-tertiary text-xs font-semibold tracking-widest uppercase mb-4">
                Who Built This
              </p>
              <h2 className="text-2xl md:text-3xl mb-6">
                This diagnostic was not built by a software company.
                It was built by a consultant who has done this work by hand.
              </h2>
              <div className="flex items-start gap-5 mb-6">
                <Image
                  src="/ryan-king.jpg"
                  alt="Ryan King, Founder of RLK Consulting"
                  width={72}
                  height={80}
                  className="rounded-lg object-cover object-[center_20%] w-[72px] h-[80px] shrink-0 border border-light shadow-sm"
                />
                <div>
                  <p className="text-sm font-semibold text-navy">Ryan L. King</p>
                  <p className="text-xs text-tertiary">Founder, RLK Consulting</p>
                </div>
              </div>
              <p className="text-foreground/70 leading-relaxed mb-8">
                Ryan spent close to fifteen years advising CIOs and senior
                technology leaders, including a decade across McKinsey &amp;
                Company and Deloitte, and wrote <em>The Human and Machine
                Company</em> (2026). This is the assessment she ran by hand
                for enterprise clients, productized: same frameworks, same
                rigor, minutes instead of six weeks.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="bg-white p-5 border border-light flex-1">
                  <div className="text-xs text-tertiary tracking-widest uppercase mb-1">
                    Background
                  </div>
                  <div className="text-sm font-semibold text-navy">
                    McKinsey &amp; Company, Deloitte
                  </div>
                </div>
                <div className="bg-white p-5 border border-light flex-1">
                  <div className="text-xs text-tertiary tracking-widest uppercase mb-1">
                    Experience
                  </div>
                  <div className="text-sm font-semibold text-navy">
                    Nearly 15 years, CIO advisory
                  </div>
                </div>
              </div>
            </div>
            <div>
              <div className="bg-white border border-light p-8">
                <p className="text-tertiary text-xs font-semibold tracking-widest uppercase mb-4">
                  The Core Thesis
                </p>
                <blockquote className="text-lg text-secondary leading-relaxed italic mb-6">
                  &ldquo;Artificial intelligence is not failing inside large
                  organizations. It is colliding with management structures
                  designed for a different information environment. The tools
                  are working. The organization surrounding them has not yet
                  adapted.&rdquo;
                </blockquote>
                <div className="border-t border-light pt-4">
                  <div className="text-sm font-semibold text-navy">
                    Ryan L. King
                  </div>
                  <div className="text-xs text-tertiary">
                    RLK Consulting
                  </div>
                </div>
              </div>

              <a
                href="https://www.rlkconsultingco.com/general-7"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 bg-white border border-light p-6 flex items-center gap-5 group hover:border-accent transition-colors block"
              >
                <Image
                  src="/book-cover.jpg"
                  alt="The Human and Machine Company by Ryan King"
                  width={80}
                  height={120}
                  className="shadow-md shrink-0 group-hover:shadow-lg transition-shadow"
                />
                <div>
                  <p className="text-tertiary text-[10px] font-semibold tracking-widest uppercase mb-1.5">
                    The Book
                  </p>
                  <p className="text-sm font-semibold text-navy mb-1">
                    The Human and Machine Company
                  </p>
                  <p className="text-xs text-foreground/60 leading-relaxed mb-2">
                    How organizations must restructure authority, governance,
                    and decision-making to capture value from AI.
                  </p>
                  <span className="text-xs font-semibold text-navy group-hover:underline">
                    Read more &rarr;
                  </span>
                </div>
              </a>


            </div>
          </div>
        </div>
      </section>

      {/* Social Proof */}
      <section className="bg-white py-16 border-y border-light">
        <div className="mx-auto max-w-6xl px-6 text-center">
          <div className="inline-flex items-center gap-3 mb-5">
            <div className="h-px w-12 bg-accent" />
            <span className="text-xs font-semibold tracking-widest uppercase text-tertiary">
              Advisory Foundation
            </span>
            <div className="h-px w-12 bg-accent" />
          </div>
          <p className="text-xl md:text-2xl text-secondary font-semibold max-w-3xl mx-auto leading-relaxed">
            Fifteen years of enterprise advisory work, distilled into eight
            minutes.
          </p>
          <div className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-8 max-w-2xl mx-auto">
            <div>
              <div className="text-2xl font-bold text-navy">5</div>
              <div className="text-xs text-tertiary mt-1">
                Hidden Dimensions
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold text-navy">22</div>
              <div className="text-xs text-tertiary mt-1">
                Adaptive Questions
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold text-navy">8</div>
              <div className="text-xs text-tertiary mt-1">
                Minutes
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold text-navy">$0</div>
              <div className="text-xs text-tertiary mt-1">
                Cost
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="bg-offwhite py-20 md:py-24">
        <div className="mx-auto max-w-6xl px-6">
          <div className="text-center mb-16">
            <h2 className="text-2xl md:text-3xl mb-3">How It Works</h2>
            <p className="text-tertiary text-base">
              Three steps. About eight minutes. Board-level clarity.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-12">
            <div className="text-center">
              <div className="w-14 h-14 mx-auto bg-navy text-white flex items-center justify-center text-xl font-bold mb-5">
                1
              </div>
              <h3 className="text-lg font-semibold mb-3">
                Complete the Assessment
              </h3>
              <p className="text-foreground/70 text-sm leading-relaxed max-w-xs mx-auto">
                Answer 22 questions that adapt to your stage while our
                research engine reads your company&apos;s public record.
              </p>
            </div>
            <div className="text-center">
              <div className="w-14 h-14 mx-auto bg-secondary text-white flex items-center justify-center text-xl font-bold mb-5">
                2
              </div>
              <h3 className="text-lg font-semibold mb-3">
                Receive Your Diagnosis
              </h3>
              <p className="text-foreground/70 text-sm leading-relaxed max-w-xs mx-auto">
                Your answers merge with that research into a scored, staged,
                dollar-quantified diagnosis.
              </p>
            </div>
            <div className="text-center">
              <div className="w-14 h-14 mx-auto bg-tertiary text-white flex items-center justify-center text-xl font-bold mb-5">
                3
              </div>
              <h3 className="text-lg font-semibold mb-3">
                Get Your Board Report
              </h3>
              <p className="text-foreground/70 text-sm leading-relaxed max-w-xs mx-auto">
                Walk away with a board-ready interactive report and a 90-day
                plan with named owners.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* What Makes This Different. side-by-side comparison */}
      <section className="bg-white py-20 md:py-24 border-t border-light">
        <div className="mx-auto max-w-6xl px-6">
          <div className="text-center mb-14">
            <h2 className="text-2xl md:text-3xl mb-3">
              This diagnostic reads how your organization decides, funds
              and ships AI.
            </h2>
          </div>
          <div className="grid md:grid-cols-2 gap-0 max-w-4xl mx-auto overflow-hidden border border-light">
            <div className="bg-offwhite p-8 md:p-10">
              <h3 className="text-xs font-bold text-foreground/40 uppercase tracking-[0.2em] mb-5">
                Most AI Assessments
              </h3>
              <ul className="text-sm text-foreground/50 space-y-3">
                {[
                  "Ask which tools you use",
                  "Measure self-reported adoption percentages",
                  "Produce generic maturity scores",
                  "Recommend \u201Cbuilding a center of excellence\u201D",
                  "Cost $50K+ and take 6 weeks",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span className="text-foreground/20 mt-0.5">&middot;</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="bg-navy p-8 md:p-10">
              <h3 className="text-xs font-bold text-white/50 uppercase tracking-[0.2em] mb-5">
                The RLK Diagnostic
              </h3>
              <ul className="text-sm text-white/80 space-y-3">
                {[
                  "Diagnoses behavioral patterns, not tool inventories",
                  "Identifies structural barriers your team cannot see from inside",
                  "Quantifies unrealized value in dollar terms",
                  "Delivers a 90-day action plan with owners by role",
                  "Free, delivered in minutes",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <svg className="w-4 h-4 text-white/40 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                    </svg>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Diagonal Divider */}
      <div className="rlk-diagonal-divider-reverse" />

      {/* What You Get */}
      <section id="what-you-get" className="bg-offwhite py-20 md:py-24">
        <div className="mx-auto max-w-6xl px-6">
          <div className="text-center mb-14">
            <h2 className="text-2xl md:text-3xl mb-3">What You Receive</h2>
            <p className="text-tertiary text-base max-w-xl mx-auto">
              The framework from RLK&apos;s six-figure advisory engagements,
              free.
            </p>
          </div>
          <div className="max-w-lg mx-auto bg-white border border-light p-10 text-center">
            <div className="text-sm font-semibold text-tertiary tracking-widest uppercase mb-4">
              RLK AI Diagnostic
            </div>
            <div className="inline-block bg-navy text-white px-5 py-2 text-sm font-bold tracking-[0.2em] uppercase mb-3">
              Complimentary
            </div>
            <p className="text-sm text-tertiary mb-8">No credit card. Email registration only.</p>
            <ul className="text-left text-sm text-foreground/80 space-y-3 mb-10">
              {[
                "22 adaptive questions across 5 dimensions",
                "Your stage, scored and classified",
                "Unrealized value, in dollars",
                "Company-specific intelligence from public filings and news",
                "Vendor guidance for your industry",
                "90-day action plan with named owners",
              ].map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <svg
                    className="w-5 h-5 text-navy shrink-0 mt-0.5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M4.5 12.75l6 6 9-13.5"
                    />
                  </svg>
                  {item}
                </li>
              ))}
            </ul>
            <Link
              href="/assessment"
              className="block bg-navy text-white px-8 py-4 text-base font-semibold hover:bg-secondary transition-colors text-center"
            >
              Begin Your Assessment
            </Link>
            <p className="text-xs text-tertiary mt-4">
              Your responses are confidential. RLK Consulting does not sell or share contact information.
            </p>
          </div>
        </div>
      </section>

      {/* Diagonal to Footer */}
      <div className="rlk-diagonal-white-to-navy" />

      {/* Footer */}
      <footer className="bg-navy text-white/70 py-14">
        <div className="mx-auto max-w-6xl px-6">
          <div className="grid md:grid-cols-3 gap-10 mb-10">
            <div>
              <div className="text-white text-sm font-bold tracking-[0.3em] uppercase mb-4">
                RLK Consulting
              </div>
              <p className="text-sm leading-relaxed mb-4">
                CIO advisory. Technology investment, translated into
                measurable organizational value.
              </p>
              <p className="text-sm">
                Founded by Ryan King. McKinsey &amp; Deloitte alum.
                Author of <em>The Human and Machine Company</em>.
              </p>
            </div>
            <div>
              <div className="text-white text-xs font-semibold tracking-widest uppercase mb-4">
                Product
              </div>
              <ul className="space-y-2 text-sm">
                <li>
                  <a
                    href="#how-it-works"
                    className="hover:text-white transition-colors"
                  >
                    How It Works
                  </a>
                </li>
                <li>
                  <a
                    href="#why-rlk"
                    className="hover:text-white transition-colors"
                  >
                    Why RLK
                  </a>
                </li>
                <li>
                  <a
                    href="#what-you-get"
                    className="hover:text-white transition-colors"
                  >
                    What You Get
                  </a>
                </li>
                <li>
                  <Link
                    href="/assessment"
                    className="hover:text-white transition-colors"
                  >
                    Start Diagnostic
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <div className="text-white text-xs font-semibold tracking-widest uppercase mb-4">
                Contact
              </div>
              <ul className="space-y-2 text-sm">
                <li>
                  <a
                    href="mailto:hello@rlkconsultingco.com"
                    className="hover:text-white transition-colors"
                  >
                    hello@rlkconsultingco.com
                  </a>
                </li>
                <li>
                  <a
                    href="https://rlkconsultingco.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-white transition-colors"
                  >
                    rlkconsultingco.com
                  </a>
                </li>
              </ul>
              <div className="text-white text-xs font-semibold tracking-widest uppercase mt-6 mb-2">
                Legal
              </div>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link href="/privacy" className="hover:text-white transition-colors">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="hover:text-white transition-colors">
                    Terms of Service
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-white/10 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-xs">
              &copy; {new Date().getFullYear()} RLK Consulting, LLC. All
              rights reserved.
            </p>
            <p className="text-xs text-white/40">
              All assessment data is treated as strictly confidential and
              is not shared with third parties.
            </p>
          </div>
        </div>
      </footer>

      {/* Mobile start bar. Keeps the one action in reach on a long page. */}
      <MobileStartBar />
      <div className="md:hidden h-[68px] bg-navy" aria-hidden="true" />
    </div>
  );
}
