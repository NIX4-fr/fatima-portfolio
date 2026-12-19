import { useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Check, ChevronLeft, ChevronRight, Copy, ExternalLink, Pause, Play, Sparkles } from "lucide-react";

import { criteria, toArabicDigits } from "@/data/portfolio";
import { cn } from "@/lib/utils";

import { Reveal } from "./Reveal";

/** Three electron shells holding the eleven criteria (3 + 4 + 4). */
const shells = [
  { size: 42, count: 3, duration: 38, reverse: false, tone: "bg-cyan", border: "border-cyan/40" },
  { size: 64, count: 4, duration: 56, reverse: true, tone: "bg-magenta", border: "border-magenta/40" },
  { size: 86, count: 4, duration: 78, reverse: false, tone: "bg-gold", border: "border-gold/40" },
].map((shell, shellIndex, all) => {
  const start = all.slice(0, shellIndex).reduce((sum, s) => sum + s.count, 0);
  return {
    ...shell,
    electrons: Array.from({ length: shell.count }, (_, i) => {
      const angle = (i / shell.count) * Math.PI * 2 + shellIndex * 0.6;
      return {
        index: start + i,
        left: `${(50 + 50 * Math.cos(angle)).toFixed(3)}%`,
        top: `${(50 + 50 * Math.sin(angle)).toFixed(3)}%`,
      };
    }),
  };
});

export function CriteriaSection() {
  const [selected, setSelected] = useState(0);
  const [paused, setPaused] = useState(false);
  const [copied, setCopied] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const active = criteria[selected] ?? criteria[0];

  const select = (index: number, scroll = false) => {
    setCopied(false);
    setSelected(index);
    if (scroll) panelRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };
  const step = (delta: number) => select((selected + delta + criteria.length) % criteria.length);

  const copyLink = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  if (!active) return null;
  const playState = paused ? "paused" : "running";

  return (
    <section id="criteria" className="scroll-mt-20 px-5 py-20 sm:px-8 sm:py-28">
      <div className="mx-auto max-w-6xl">
        <Reveal className="text-center">
          <p className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-1.5 text-sm font-medium text-cyan">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            أحد عشر معيارًا · أحد عشر إلكترونًا
          </p>
          <h2 className="mt-4 font-display text-4xl font-extrabold sm:text-6xl">
            ذرّة <span className="text-spectrum spectrum-shift">معايير الأداء</span>
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base text-muted-foreground sm:text-lg">
            كل إلكترون معيار. اضغطي على أي رقم ليظهر الباركود الخاص به وتفتحي شواهده.
          </p>
        </Reveal>

        <div className="mt-10 grid items-center gap-10 lg:grid-cols-2">
          <Reveal>
            <div className="relative mx-auto aspect-square w-full max-w-[440px]">
              {shells.map((shell) => (
                <div
                  key={shell.size}
                  className={cn("spin-orbit absolute inset-0 m-auto rounded-full border border-dashed", shell.border)}
                  style={{
                    width: `${shell.size}%`,
                    height: `${shell.size}%`,
                    animationDuration: `${shell.duration}s`,
                    animationDirection: shell.reverse ? "reverse" : "normal",
                    animationPlayState: playState,
                  }}
                >
                  {shell.electrons.map(({ index, left, top }) => {
                    const criterion = criteria[index];
                    if (!criterion) return null;
                    const isActive = index === selected;
                    return (
                      <div key={index} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left, top }}>
                        <button
                          type="button"
                          aria-label={`المعيار ${toArabicDigits(criterion.number)}: ${criterion.title}`}
                          aria-pressed={isActive}
                          onClick={() => select(index)}
                          className={cn(
                            "spin-orbit flex h-10 w-10 cursor-pointer items-center justify-center rounded-full font-display text-lg font-extrabold text-background transition-[scale,box-shadow] duration-300 hover:scale-125 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground",
                            shell.tone,
                            isActive && "scale-125 ring-4 ring-foreground",
                          )}
                          style={{
                            animationDuration: `${shell.duration}s`,
                            animationDirection: shell.reverse ? "normal" : "reverse",
                            animationPlayState: playState,
                          }}
                        >
                          {toArabicDigits(criterion.number)}
                        </button>
                      </div>
                    );
                  })}
                </div>
              ))}
              <div
                aria-hidden="true"
                className="bg-cta pulse-core absolute inset-0 m-auto flex h-[22%] w-[22%] items-center justify-center rounded-full font-display text-3xl font-extrabold text-primary-foreground sm:text-4xl"
              >
                <span key={selected} className="pop-in">
                  {toArabicDigits(active.number)}
                </span>
              </div>
            </div>
            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={() => setPaused((value) => !value)}
                className="glass inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                {paused ? <Play className="h-4 w-4" aria-hidden="true" /> : <Pause className="h-4 w-4" aria-hidden="true" />}
                {paused ? "تشغيل الدوران" : "إيقاف الدوران"}
              </button>
            </div>
          </Reveal>

          <div ref={panelRef} id="criterion-panel" aria-live="polite" className="scroll-mt-24">
            <article key={selected} className="glass pop-in shadow-glow overflow-hidden rounded-3xl">
              <div className="bg-spectrum h-1.5" aria-hidden="true" />
              <div className="p-6 text-center sm:p-8">
                <p className="text-sm font-medium text-cyan">
                  المعيار {toArabicDigits(active.number)} من {toArabicDigits(criteria.length)}
                </p>
                <h3 className="mt-2 font-display text-2xl font-extrabold leading-snug sm:text-3xl">{active.title}</h3>
                <p className="mt-2 text-base text-muted-foreground">
                  <span className="font-bold text-gold">الأثر: </span>
                  {active.impact}
                </p>

                <div className="mx-auto mt-6 w-fit rounded-2xl bg-foreground p-4 text-background shadow-gold">
                  <QRCodeSVG
                    value={active.url}
                    size={180}
                    level="M"
                    fgColor="currentColor"
                    bgColor="transparent"
                    title={`باركود شواهد المعيار ${toArabicDigits(active.number)}`}
                  />
                </div>
                <p className="mt-3 text-sm text-muted-foreground">امسحي الباركود بالكاميرا أو افتحي الشواهد مباشرة.</p>

                <a
                  href={active.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-gold-gradient shadow-gold mt-5 flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-base font-bold text-background transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
                >
                  <ExternalLink className="h-5 w-5" aria-hidden="true" />
                  فتح الشواهد في Google Drive
                </a>
                <button
                  type="button"
                  onClick={() => void copyLink(active.url)}
                  className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
                  {copied ? "تم نسخ الرابط" : "نسخ الرابط"}
                </button>
              </div>
              <div className="flex items-center justify-between border-t border-border px-3 py-3">
                <button
                  type="button"
                  onClick={() => step(-1)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full px-4 py-2 text-sm font-bold transition-colors hover:bg-accent"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  المعيار السابق
                </button>
                <button
                  type="button"
                  onClick={() => step(1)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full px-4 py-2 text-sm font-bold transition-colors hover:bg-accent"
                >
                  المعيار التالي
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </article>
          </div>
        </div>

        <Reveal className="mt-14">
          <h3 className="text-center font-display text-2xl font-bold">كل المعايير في لمحة</h3>
          <ul id="all-criteria" className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {criteria.map((criterion, index) => (
              <li key={criterion.number}>
                <button
                  type="button"
                  onClick={() => select(index, true)}
                  aria-current={index === selected}
                  className={cn(
                    "glass grid h-full w-full cursor-pointer grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-2xl p-3 text-right transition duration-300 hover:-translate-y-1 hover:border-cyan focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    index === selected && "border-cyan bg-accent",
                  )}
                >
                  <span className="bg-cta flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-display text-lg font-extrabold text-primary-foreground">
                    {toArabicDigits(criterion.number)}
                  </span>
                  <span className="min-w-0 font-medium leading-snug">{criterion.title}</span>
                </button>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
