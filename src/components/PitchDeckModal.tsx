import { useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Grid,
  Maximize2,
  Minimize2,
  MessageSquareText,
  Presentation,
  RefreshCw,
  X,
} from "lucide-react";
import {
  PITCH_SLIDES,
  type PitchSlide,
  type SlideCard,
} from "../data/pitchDeckData";
import { downloadPitchDeckPptx } from "../lib/exportPitchPptx";

interface PitchDeckModalProps {
  open: boolean;
  onClose: () => void;
}

function accentClasses(accent?: "emerald" | "gold" | "teal") {
  if (accent === "gold") {
    return {
      bar: "bg-[#F59E0B]",
      badge: "text-[#FCD34D]",
      bullet: "bg-[#F59E0B]",
      border: "border-[#F59E0B]/35",
    };
  }
  if (accent === "teal") {
    return {
      bar: "bg-[#2DD4BF]",
      badge: "text-[#5EEAD4]",
      bullet: "bg-[#2DD4BF]",
      border: "border-[#2DD4BF]/35",
    };
  }
  return {
    bar: "bg-[#00E676]",
    badge: "text-[#4ADE80]",
    bullet: "bg-[#00E676]",
    border: "border-[#00E676]/35",
  };
}

function SlideCardView({ card, compact = false }: { card: SlideCard; compact?: boolean }) {
  const a = accentClasses(card.accent);
  return (
    <div
      className={`relative rounded-xl bg-[#08130E]/92 border border-[#194230] ${a.border} overflow-hidden flex flex-col h-full`}
    >
      <div className={`h-[3px] w-full ${a.bar} opacity-90`} />
      <div className={`${compact ? "p-3.5" : "p-4 sm:p-5"} flex-1 flex flex-col`}>
        {card.badge && (
          <span className={`font-mono text-[10px] font-bold tracking-wider uppercase ${a.badge}`}>
            {card.badge}
          </span>
        )}
        <h3 className={`font-display ${compact ? "text-sm sm:text-base" : "text-base sm:text-lg"} font-extrabold text-white mt-0.5 leading-snug`}>
          {card.title}
        </h3>
        {card.subtitle && (
          <p className="font-mono text-[10px] text-slate-400 mt-0.5">{card.subtitle}</p>
        )}
        <ul className={`${compact ? "mt-2 space-y-1.5" : "mt-3 space-y-2"} text-xs text-slate-200 leading-relaxed`}>
          {card.bullets.map((b, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${a.bullet}`} />
              <span>{b}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function renderBoldLead(text: string) {
  const idx = text.indexOf(":");
  if (idx > 0 && idx < 42) {
    return (
      <>
        <strong className="text-white font-semibold">{text.slice(0, idx + 1)}</strong>{" "}
        <span className="text-slate-300">{text.slice(idx + 1).trim()}</span>
      </>
    );
  }
  return <span className="text-slate-200">{text}</span>;
}

function SlideContent({ slide }: { slide: PitchSlide }) {
  if (slide.layout === "cover") {
    return (
      <div className="relative h-full flex flex-col justify-between p-6 sm:p-12 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-[420px] h-[420px] rounded-full bg-[#00E676]/12 blur-3xl"
        />
        <div className="relative z-10 max-w-4xl space-y-4 sm:space-y-6 pt-2 sm:pt-6">
          <span className="inline-flex items-center px-3 py-1 rounded-md text-[11px] font-mono font-bold tracking-widest uppercase bg-[#0C1F17] text-[#4ADE80] border border-[#00E676]/45 shadow-[0_0_16px_-4px_rgba(0,230,118,0.45)]">
            {slide.tag}
          </span>
          <h1 className="font-display text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight leading-none text-white">
            Broke2
            <span className="text-[#00E676] emerald-text-glow">Bankable</span>
          </h1>
          <p className="text-sm sm:text-xl text-slate-200 leading-relaxed max-w-3xl">
            {slide.subtitle}
          </p>
          <div className="h-1 w-32 rounded-full bg-[#00E676] shadow-[0_0_18px_rgba(0,230,118,0.85)]" />
        </div>

        <div className="relative z-10 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mt-8">
          {(slide.stats ?? []).map((st, idx) => (
            <div
              key={st.label}
              className="rounded-xl bg-[#08130E]/90 border border-[#194230] p-4 sm:p-5"
            >
              <p
                className={`font-display text-2xl sm:text-3xl font-extrabold tabular-nums ${
                  idx === 3 ? "text-[#FCD34D]" : "text-[#00E676] emerald-text-glow"
                }`}
              >
                {st.value}
              </p>
              <p className="text-xs sm:text-sm font-bold text-white mt-1">{st.label}</p>
              {st.sub && <p className="text-[11px] text-slate-400 mt-0.5">{st.sub}</p>}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col p-5 sm:p-8 lg:p-10 gap-4 sm:gap-5 overflow-y-auto">
      {/* Slide Header */}
      <div className="shrink-0">
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center px-2.5 py-0.5 rounded text-[10px] font-mono font-bold tracking-wider uppercase bg-[#0C1F17] text-[#4ADE80] border border-[#1E523B]">
            {slide.tag}
          </span>
          <span className="font-mono text-xs font-bold text-[#4ADE80] tabular-nums">
            {String(slide.number).padStart(2, "0")} / {String(PITCH_SLIDES.length).padStart(2, "0")}
          </span>
        </div>
        <h2 className="font-display text-xl sm:text-3xl font-extrabold text-white mt-2 tracking-tight leading-tight">
          {slide.title}
        </h2>
        <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-4xl">
          {slide.subtitle}
        </p>
      </div>

      {/* Slide Body */}
      <div className="flex-1 min-h-0">
        {slide.layout === "two-col" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 h-full">
            {(slide.columns ?? []).slice(0, 2).map((col) => {
              const a = accentClasses(col.accent);
              return (
                <div
                  key={col.heading}
                  className="rounded-xl bg-[#08130E]/92 border border-[#194230] overflow-hidden flex flex-col"
                >
                  <div className={`h-[3px] w-full ${a.bar}`} />
                  <div className="p-4 sm:p-5 flex-1">
                    {col.badge && (
                      <span className={`font-mono text-[10px] font-bold tracking-wider uppercase ${a.badge}`}>
                        {col.badge}
                      </span>
                    )}
                    <h3 className="font-display text-base sm:text-lg font-extrabold text-white mt-0.5">
                      {col.heading}
                    </h3>
                    <ul className="mt-3 space-y-2.5 text-xs sm:text-[13px] leading-relaxed">
                      {col.items.map((item, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <span className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${a.bullet}`} />
                          <span>{renderBoldLead(item)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {slide.layout === "stats-grid" && (
          <div className="flex flex-col gap-4 h-full">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {(slide.stats ?? []).map((st, idx) => (
                <div
                  key={st.label}
                  className={`rounded-xl bg-[#0C1F17]/90 border p-3.5 sm:p-4 ${
                    idx === 3 ? "border-[#F59E0B]/45" : "border-[#1B4D36]"
                  }`}
                >
                  <p
                    className={`font-display text-xl sm:text-2xl font-extrabold tabular-nums ${
                      idx === 3 ? "text-[#FCD34D]" : "text-[#00E676]"
                    }`}
                  >
                    {st.value}
                  </p>
                  <p className="text-xs font-bold text-white mt-0.5">{st.label}</p>
                  {st.sub && <p className="text-[11px] text-slate-400">{st.sub}</p>}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 flex-1">
              {(slide.cards ?? []).map((card) => (
                <SlideCardView key={card.title} card={card} />
              ))}
            </div>
          </div>
        )}

        {slide.layout === "module-map" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {(slide.cards ?? []).slice(0, 6).map((card) => (
              <SlideCardView key={card.title} card={card} compact />
            ))}
          </div>
        )}

        {slide.layout === "table" && slide.table && (
          <div className="rounded-xl border border-[#194230] overflow-x-auto bg-[#06100C]/90">
            <table className="w-full text-left border-collapse text-xs sm:text-[13px]">
              <thead>
                <tr className="bg-[#0C1F17] border-b border-[#00E676]/50">
                  {slide.table.headers.map((h) => (
                    <th
                      key={h}
                      className="px-4 py-2.5 font-display font-bold text-[#4ADE80] whitespace-nowrap"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#143325]">
                {slide.table.rows.map((row, rIdx) => (
                  <tr
                    key={rIdx}
                    className={rIdx % 2 === 0 ? "bg-[#08130E]/80" : "bg-[#050C09]/80"}
                  >
                    {row.cells.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className={`px-4 py-2.5 align-top ${
                          cIdx === 0
                            ? "font-mono font-semibold text-white whitespace-nowrap"
                            : cIdx === 1
                              ? "text-[#FCD34D] font-medium"
                              : "text-slate-300"
                        }`}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {slide.layout === "timeline" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {(slide.timeline ?? []).map((item) => (
              <div
                key={item.step}
                className="rounded-xl bg-[#08130E]/92 border border-[#194230] p-4 flex flex-col gap-2"
              >
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-md font-mono text-xs font-extrabold bg-[#00E676] text-[#020504] shadow-[0_0_12px_rgba(0,230,118,0.45)]">
                    {item.step}
                  </span>
                  <span className="font-mono text-xs font-bold text-[#FCD34D]">
                    {item.time}
                  </span>
                </div>
                <h3 className="font-display text-sm sm:text-base font-extrabold text-white leading-snug mt-0.5">
                  {item.title}
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        )}

        {slide.layout === "roadmap" && (
          <div className="flex flex-col gap-4 h-full">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 flex-1">
              {(slide.cards ?? []).map((card) => (
                <SlideCardView key={card.title} card={card} />
              ))}
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {(slide.stats ?? []).map((st, idx) => (
                <div
                  key={st.label}
                  className={`rounded-xl bg-[#0C1F17]/90 border p-3 ${
                    idx === 3 ? "border-[#00E676]/55" : "border-[#194230]"
                  }`}
                >
                  <p
                    className={`font-display text-xl sm:text-2xl font-extrabold tabular-nums ${
                      idx === 3 ? "text-[#FCD34D]" : "text-[#00E676]"
                    }`}
                  >
                    {st.value}
                  </p>
                  <p className="text-xs font-bold text-white">{st.label}</p>
                  {st.sub && <p className="text-[10px] text-slate-400">{st.sub}</p>}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Footer note */}
      {slide.footerNote && (
        <div className="shrink-0 pt-2.5 border-t border-[#143325] flex items-center justify-between gap-4 text-[11px] text-slate-400">
          <span>{slide.footerNote}</span>
          <span className="font-display font-bold text-[#00E676] hidden sm:inline">
            Broke2Bankable
          </span>
        </div>
      )}
    </div>
  );
}

export function PitchDeckModal({ open, onClose }: PitchDeckModalProps) {
  const [index, setIndex] = useState(0);
  const [showGrid, setShowGrid] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [exportState, setExportState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const containerRef = useRef<HTMLDivElement>(null);

  const total = PITCH_SLIDES.length;
  const slide = PITCH_SLIDES[index];

  const goPrev = () => setIndex((i) => Math.max(0, i - 1));
  const goNext = () => setIndex((i) => Math.min(total - 1, i + 1));

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (showGrid) setShowGrid(false);
        else onClose();
      } else if (e.key === "ArrowRight" || e.key === " ") {
        if (!showGrid) {
          e.preventDefault();
          setIndex((i) => Math.min(total - 1, i + 1));
        }
      } else if (e.key === "ArrowLeft") {
        if (!showGrid) {
          e.preventDefault();
          setIndex((i) => Math.max(0, i - 1));
        }
      } else if (e.key.toLowerCase() === "g") {
        setShowGrid((v) => !v);
      } else if (e.key.toLowerCase() === "n") {
        setShowNotes((v) => !v);
      } else if (e.key.toLowerCase() === "f") {
        if (document.fullscreenElement) {
          void document.exitFullscreen().catch(() => {});
        } else {
          void containerRef.current?.requestFullscreen?.().catch(() => {});
        }
      }
    };

    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    window.addEventListener("keydown", handleKey);
    document.addEventListener("fullscreenchange", handleFsChange);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
      document.removeEventListener("fullscreenchange", handleFsChange);
    };
  }, [open, onClose, showGrid, total]);

  const handleToggleFullscreen = () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    } else {
      void containerRef.current?.requestFullscreen?.().catch(() => {});
    }
  };

  const handleExportPptx = async () => {
    setExportState("loading");
    try {
      await downloadPitchDeckPptx();
      setExportState("done");
      window.setTimeout(() => setExportState("idle"), 2600);
    } catch {
      setExportState("error");
      window.setTimeout(() => setExportState("idle"), 3000);
    }
  };

  if (!open) return null;

  const progressPct = ((index + 1) / total) * 100;

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label="Broke2Bankable 12-Slide Hackathon Pitch Deck"
      className="fixed inset-0 z-50 bg-[#020504]/98 backdrop-blur-xl flex flex-col text-[#ECFDF5] no-print"
    >
      {/* Top Toolbar */}
      <header className="shrink-0 h-14 px-3 sm:px-6 border-b border-[#143325] bg-[#040A08]/95 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <Presentation className="w-4 h-4 text-[#00E676] shrink-0" />
          <span className="font-display font-bold text-xs sm:text-sm text-white truncate">
            Broke2Bankable Pitch Deck
          </span>
          <span className="hidden sm:inline font-mono text-[11px] px-2 py-0.5 rounded bg-[#0C1F17] text-[#4ADE80] border border-[#1E523B] shrink-0 tabular-nums">
            {index + 1} / {total}
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowGrid((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
              showGrid
                ? "bg-[#113224] text-[#4ADE80] border-[#00E676]"
                : "bg-[#08130E] text-slate-300 border-[#194230] hover:border-[#00E676] hover:text-white"
            }`}
            title="All slides (G)"
          >
            <Grid className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Slides</span>
          </button>

          <button
            type="button"
            onClick={() => setShowNotes((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
              showNotes
                ? "bg-[#113224] text-[#4ADE80] border-[#00E676]"
                : "bg-[#08130E] text-slate-300 border-[#194230] hover:border-[#00E676] hover:text-white"
            }`}
            title="Speaker notes (N)"
          >
            <MessageSquareText className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Notes</span>
          </button>

          <button
            type="button"
            onClick={handleToggleFullscreen}
            className="hidden sm:inline-flex items-center p-1.5 rounded-lg text-slate-300 bg-[#08130E] border border-[#194230] hover:border-[#00E676] hover:text-white cursor-pointer"
            title="Fullscreen (F)"
            aria-label="Toggle fullscreen"
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={handleExportPptx}
            disabled={exportState === "loading"}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold emerald-shine-btn transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            {exportState === "loading" ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : exportState === "done" ? (
              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
            ) : (
              <Download className="w-3.5 h-3.5 stroke-[2.5]" />
            )}
            <span>
              {exportState === "loading"
                ? "Generating…"
                : exportState === "done"
                  ? "PPTX Saved"
                  : exportState === "error"
                    ? "Retry .PPTX"
                    : "Download .PPTX"}
            </span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
            aria-label="Close pitch deck"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Stage */}
      <div className="relative flex-1 min-h-0 flex flex-col items-center justify-center p-3 sm:p-6 overflow-hidden">
        {/* Bottom Glowing Wave Stroke Accent inside stage */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 120"
          preserveAspectRatio="none"
          className="pointer-events-none absolute bottom-0 left-0 right-0 w-full h-20 opacity-45"
        >
          <path
            d="M0,70 C240,120 480,15 720,65 C960,115 1200,25 1440,68"
            fill="none"
            stroke="#00E676"
            strokeWidth="2.2"
          />
          <path
            d="M0,92 C320,38 640,118 960,72 C1180,40 1320,96 1440,86"
            fill="none"
            stroke="#4ADE80"
            strokeWidth="1.2"
            strokeOpacity="0.6"
          />
        </svg>

        {showGrid ? (
          <div className="relative z-10 w-full max-w-6xl h-full overflow-y-auto py-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
              {PITCH_SLIDES.map((s, idx) => {
                const active = idx === index;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setIndex(idx);
                      setShowGrid(false);
                    }}
                    className={`text-left rounded-xl p-4 border transition-all cursor-pointer flex flex-col gap-1.5 ${
                      active
                        ? "bg-[#113224] border-[#00E676] shadow-[0_0_18px_-4px_rgba(0,230,118,0.5)]"
                        : "bg-[#08130E]/92 border-[#194230] hover:border-[#00E676]/70"
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono">
                      <span className="text-[#4ADE80] font-bold">
                        {String(s.number).padStart(2, "0")}
                      </span>
                      <span className="text-slate-500 uppercase truncate max-w-[160px]">
                        {s.layout}
                      </span>
                    </div>
                    <p className="font-display text-sm font-extrabold text-white leading-snug">
                      {s.title}
                    </p>
                    <p className="text-[11px] text-slate-400 line-clamp-2">
                      {s.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="relative z-10 w-full max-w-[1220px] flex-1 min-h-0 flex items-center justify-center">
            <div className="w-full h-full max-h-[680px] rounded-2xl bg-[#040B08]/95 border border-[#1B4D36] shadow-[0_0_50px_-15px_rgba(0,230,118,0.28)] overflow-hidden relative">
              <div className="absolute inset-x-0 top-0 h-[3px] bg-[#00E676] shadow-[0_0_16px_rgba(0,230,118,0.9)] z-10" />
              <SlideContent slide={slide} />
            </div>
          </div>
        )}
      </div>

      {/* Optional Speaker Notes Panel */}
      {showNotes && !showGrid && (
        <div className="shrink-0 px-4 sm:px-8 py-3 bg-[#06100C] border-t border-[#194230] text-xs text-slate-200 max-h-28 overflow-y-auto">
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#FCD34D] mr-2">
            Speaker Notes (Slide {slide.number}):
          </span>
          {slide.speakerNotes}
        </div>
      )}

      {/* Bottom Controls + Progress Bar */}
      <footer className="shrink-0 border-t border-[#143325] bg-[#040A08]/95">
        <div className="h-0.5 bg-[#0C1F17] w-full">
          <div
            className="h-full bg-[#00E676] shadow-[0_0_10px_rgba(0,230,118,0.9)] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <div className="px-3 sm:px-6 h-14 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={goPrev}
            disabled={index === 0}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#08130E] text-white border border-[#194230] hover:border-[#00E676] disabled:opacity-35 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Prev</span>
          </button>

          <div className="flex items-center gap-1.5 overflow-x-auto max-w-full py-1">
            {PITCH_SLIDES.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setIndex(idx);
                  setShowGrid(false);
                }}
                aria-label={`Go to slide ${s.number}: ${s.title}`}
                title={`${s.number}. ${s.title}`}
                className={`h-2 rounded-full transition-all cursor-pointer shrink-0 ${
                  idx === index
                    ? "w-7 bg-[#00E676] shadow-[0_0_10px_rgba(0,230,118,0.85)]"
                    : "w-2 bg-[#1B4D36] hover:bg-[#4ADE80]/70"
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={goNext}
            disabled={index === total - 1}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#08130E] text-white border border-[#194230] hover:border-[#00E676] disabled:opacity-35 cursor-pointer"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </footer>
    </div>
  );
}
