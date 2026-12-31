import { useEffect, useRef, useState } from "react";
import { ArrowRight, RefreshCw, Send, X } from "lucide-react";
import { AgentLanguage, CoachAction, CoachMessage } from "../types";

interface CoachDrawerProps {
  open: boolean;
  onClose: () => void;
  language: AgentLanguage;
  onLanguageChange: (lang: AgentLanguage) => void;
  messages: CoachMessage[];
  loading: boolean;
  error: string | null;
  onSendMessage: (text: string) => void;
  onRequestCheckIn: () => void;
  onExecuteAction: (action: CoachAction, messageId: string) => void;
}

function renderFormattedText(text: string) {
  // Safe React rendering for simple **bold** segments and newlines
  const paragraphs = text.split(/\n+/);
  return paragraphs.map((para, pIdx) => {
    const parts = para.split(/(\*\*[^*]+\*\*)/g);
    return (
      <p key={pIdx} className={pIdx > 0 ? "mt-2" : ""}>
        {parts.map((part, idx) => {
          if (part.startsWith("**") && part.endsWith("**")) {
            return (
              <strong key={idx} className="font-semibold text-white">
                {part.slice(2, -2)}
              </strong>
            );
          }
          return <span key={idx}>{part}</span>;
        })}
      </p>
    );
  });
}

export function CoachDrawer({
  open,
  onClose,
  language,
  onLanguageChange,
  messages,
  loading,
  error,
  onSendMessage,
  onRequestCheckIn,
  onExecuteAction,
}: CoachDrawerProps) {
  const [input, setInput] = useState("");
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages.length, loading, open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;
    onSendMessage(trimmed);
    setInput("");
  };

  const starterPrompts =
    language === "hinglish"
      ? [
          "Mera mahina end kaise chalega?",
          "Sabse zyada paisa kaha waste ho raha?",
          "₹5,000 save karne ka plan batao",
        ]
      : [
          "How will my month end look?",
          "Where can I cut spending fastest?",
          "Build a 30-day savings plan",
        ];

  return (
    <>
      {/* Soft backdrop on mobile */}
      <div
        className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px] lg:hidden"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        className="fixed inset-y-0 right-0 z-50 w-full sm:w-[400px] bg-[#0A101A]/95 backdrop-blur-2xl border-l border-white/[0.1] flex flex-col animate-coach-in"
        aria-label="Aria proactive AI coach"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-white leading-tight">
              Aria
            </h2>
            <p className="text-xs text-slate-400">
              Proactive financial coach
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg p-0.5 bg-white/[0.05] border border-white/[0.08]">
              <button
                type="button"
                onClick={() => onLanguageChange("hinglish")}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                  language === "hinglish"
                    ? "bg-emerald-500 text-slate-950"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Hinglish
              </button>
              <button
                type="button"
                onClick={() => onLanguageChange("english")}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                  language === "english"
                    ? "bg-emerald-500 text-slate-950"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                English
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close coach panel"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Sub-bar with manual proactive check-in trigger */}
        <div className="px-5 py-2.5 border-b border-white/[0.06] flex items-center justify-between text-xs">
          <span className="text-slate-400">
            Reaches out automatically on changes
          </span>
          <button
            type="button"
            onClick={onRequestCheckIn}
            disabled={loading}
            className="inline-flex items-center gap-1.5 text-emerald-300 hover:text-emerald-200 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw
              className={`w-3 h-3 ${loading ? "animate-spin" : ""}`}
            />
            Check in now
          </button>
        </div>

        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
          {messages.length === 0 && !loading && !error && (
            <div className="py-6 space-y-4">
              <p className="text-sm text-slate-300 leading-relaxed">
                Aria reviews your balance, spending caps, and goals to speak up
                first with timely tips. Ask anything below or request a fresh
                check-in.
              </p>
              <div className="space-y-2">
                {starterPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => onSendMessage(prompt)}
                    className="w-full text-left px-3.5 py-2.5 rounded-xl text-xs text-slate-200 bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.07] transition-colors cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) => {
            const isUser = msg.role === "user";
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    isUser
                      ? "bg-emerald-500 text-slate-950 font-medium"
                      : msg.proactive
                        ? "bg-emerald-950/35 border border-emerald-500/25 text-slate-100"
                        : "bg-white/[0.06] border border-white/[0.08] text-slate-200"
                  }`}
                >
                  {!isUser && msg.proactive && (
                    <p className="text-[11px] font-medium text-emerald-300 mb-1">
                      Aria reached out · {msg.headline || "Check-in"}
                    </p>
                  )}

                  {isUser ? msg.text : renderFormattedText(msg.text)}

                  {!isUser &&
                    msg.suggestedAction &&
                    msg.suggestedAction.type !== "none" && (
                      <button
                        type="button"
                        disabled={msg.actionUsed}
                        onClick={() =>
                          onExecuteAction(msg.suggestedAction!, msg.id)
                        }
                        className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500/20 text-emerald-200 border border-emerald-400/25 hover:bg-emerald-500/30 transition-colors disabled:opacity-50 disabled:cursor-default cursor-pointer"
                      >
                        {msg.actionUsed ? "Completed" : msg.suggestedAction.label}
                        {!msg.actionUsed && (
                          <ArrowRight className="w-3 h-3" />
                        )}
                      </button>
                    )}
                </div>

                {!isUser && msg.quickReplies && msg.quickReplies.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5 max-w-[92%]">
                    {msg.quickReplies.map((qr) => (
                      <button
                        key={qr}
                        type="button"
                        disabled={loading}
                        onClick={() => onSendMessage(qr)}
                        className="px-3 py-1.5 rounded-lg text-xs text-slate-300 hover:text-white bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        {qr}
                      </button>
                    ))}
                  </div>
                )}

                <span className="mt-1 px-1 text-[10px] text-slate-500 font-mono tabular-nums">
                  {msg.timestamp}
                </span>
              </div>
            );
          })}

          {loading && (
            <div className="flex items-start">
              <div className="rounded-2xl px-4 py-3 bg-white/[0.05] border border-white/[0.07] text-xs text-slate-400 flex items-center gap-2">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-300" />
                Aria is thinking…
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl px-4 py-3 bg-rose-950/40 border border-rose-500/30 text-xs text-rose-200 space-y-2">
              <p>{error}</p>
              <button
                type="button"
                onClick={onRequestCheckIn}
                className="font-semibold text-rose-100 underline underline-offset-4 cursor-pointer"
              >
                Retry check-in
              </button>
            </div>
          )}

          <div ref={endRef} />
        </div>

        {/* Input Composer */}
        <form
          onSubmit={handleSubmit}
          className="p-4 border-t border-white/[0.08] bg-[#070B11]/80"
        >
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                language === "hinglish"
                  ? "Aria se kuch bhi poochho…"
                  : "Ask Aria about your money…"
              }
              className="flex-1 px-3.5 py-2.5 rounded-xl text-sm bg-white/[0.05] border border-white/[0.1] text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              aria-label="Send message"
              className="p-2.5 rounded-xl bg-emerald-500 text-slate-950 hover:bg-emerald-400 disabled:opacity-40 disabled:hover:bg-emerald-500 transition-colors cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </form>
      </aside>
    </>
  );
}
