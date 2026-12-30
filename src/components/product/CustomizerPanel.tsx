"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  Bookmark,
  BookmarkCheck,
  Check,
  Copy,
  RotateCcw,
  Share2,
  TriangleAlert,
  Wand2,
} from "lucide-react";
import type { Product } from "@/data/products";
import { DesignBadge } from "@/components/ui/DesignBadge";
import { copyTextToClipboard } from "@/lib/clipboard";
import { colorNameForHex, designSharePath, isLightColor, resolveDesignForParts, weightedPartColors } from "@/lib/design";
import { cn } from "@/lib/format";

interface CustomizerPanelProps {
  product: Product;
  /** Current part id → hex colour map. */
  colors: Record<string, string>;
  selectedPart: string;
  onSelectPart: (partId: string) => void;
  onPickColor: (partId: string, hex: string) => void;
  /** Applies a validated design code (from the paste loader). */
  onApplyDesign: (colors: Record<string, string>, code: string) => void;
  /** Selects a preset colourway (used by the whole-model fallback). */
  onSelectColorway?: (index: number) => void;
  /** False when the loaded model has no named sub-meshes for per-part recolouring. */
  partsEnabled?: boolean;
  onReset: () => void;
  onShuffle: () => void;
  designCode: string;
  saved: boolean;
  onToggleSave: () => void;
}

type Feedback = { tone: "error" | "success"; message: string } | null;

export function CustomizerPanel({
  product,
  colors,
  selectedPart,
  onSelectPart,
  onPickColor,
  onApplyDesign,
  onSelectColorway,
  partsEnabled = true,
  onReset,
  onShuffle,
  designCode,
  saved,
  onToggleSave,
}: CustomizerPanelProps) {
  const [codeInput, setCodeInput] = useState("");
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [copiedFor, setCopiedFor] = useState<{ kind: "code" | "link"; code: string } | null>(null);
  const [shareNotice, setShareNotice] = useState<string | null>(null);
  const copyTimer = useRef<number | null>(null);
  // Any change to the design clears the "copied" confirmation (derived, so no effect needed).
  const copied = copiedFor && copiedFor.code === designCode ? copiedFor.kind : null;

  const perPartEnabled = partsEnabled && product.hasNamedParts && product.customizableParts.length > 0;
  const partIds = useMemo(
    () => (perPartEnabled ? product.customizableParts.map((part) => part.id) : []),
    [perPartEnabled, product.customizableParts],
  );
  const activePart =
    product.customizableParts.find((part) => part.id === selectedPart) ??
    product.customizableParts[0] ?? { id: "whole", label: "Colour", description: "", weight: 1 };
  const activeHex = (colors[activePart.id] ?? colors.whole ?? product.colors[0]?.hex ?? "#111111").toUpperCase();
  const badgeColors = useMemo(
    () => weightedPartColors(product.customizableParts, colors),
    [product.customizableParts, colors],
  );

  useEffect(
    () => () => {
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
    },
    [],
  );

  if (!perPartEnabled) {
    const wholeHex = (colors.whole ?? product.colors[0]?.hex ?? "#111111").toUpperCase();
    return (
      <section
        aria-labelledby="customizer-title"
        className="relative overflow-hidden rounded-[2rem] bg-ink p-5 text-white shadow-lift sm:p-7"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-volt/15 blur-3xl"
        />
        <div className="relative">
          <p className="eyebrow flex items-center gap-2 text-volt">
            <span className="h-1.5 w-1.5 rounded-full bg-volt" aria-hidden="true" />
            Colour presets
          </p>
          <h2 id="customizer-title" className="headline mt-2 text-3xl sm:text-4xl">
            Pick a colourway.
          </h2>
          <p className="mt-2 max-w-md text-[13px] leading-relaxed text-white/60">
            This model doesn&apos;t expose named sub-meshes for per-part recolouring, so the 3D preview uses
            whole-shoe colour presets. Choose a colourway below — no design code is needed.
          </p>
          <div className="mt-6 flex flex-wrap gap-2.5" role="group" aria-label="Whole-model colour presets">
            {product.colors.map((colorway, index) => {
              const active = wholeHex === colorway.hex.toUpperCase();
              return (
                <button
                  key={colorway.name}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    if (onSelectColorway) onSelectColorway(index);
                    else onApplyDesign({ whole: colorway.hex }, "");
                  }}
                  className={cn(
                    "inline-flex items-center gap-2.5 rounded-full border px-4 py-2.5 text-left text-sm font-semibold transition active:scale-[0.97]",
                    active
                      ? "border-volt bg-volt text-ink"
                      : "border-white/15 bg-white/[0.06] text-white hover:border-white/35 hover:bg-white/[0.12]",
                  )}
                >
                  <span
                    className="h-6 w-6 rounded-full border border-white/40 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.08)]"
                    style={{ backgroundColor: colorway.hex }}
                    aria-hidden="true"
                  />
                  {colorway.name}
                </button>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  function flashCopied(kind: "code" | "link") {
    setCopiedFor({ kind, code: designCode });
    if (copyTimer.current) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopiedFor(null), 2400);
  }

  async function handleCopyCode() {
    const ok = await copyTextToClipboard(designCode);
    if (ok) {
      setShareNotice(null);
      flashCopied("code");
    } else {
      setFeedback({
        tone: "error",
        message: "Clipboard access was blocked — select the code above and copy it manually.",
      });
    }
  }

  async function handleShareLink() {
    const link = `${window.location.origin}${designSharePath(product.slug, designCode)}`;
    const ok = await copyTextToClipboard(link);
    if (ok) {
      flashCopied("link");
      setShareNotice("Share link copied — anyone who opens it lands in the 3D studio with your exact colours.");
    } else {
      setFeedback({
        tone: "error",
        message: "Clipboard access was blocked — copy the page URL from your address bar instead.",
      });
    }
  }

  function handlePick(partId: string, hex: string) {
    setFeedback(null);
    setShareNotice(null);
    onPickColor(partId, hex);
  }

  function handleLoadCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = resolveDesignForParts(codeInput, partIds);
    if (!result.ok) {
      setShareNotice(null);
      setFeedback({ tone: "error", message: result.error });
      return;
    }
    onApplyDesign(result.colors, result.code);
    setCodeInput("");
    setFeedback({
      tone: "success",
      message: `Design loaded — all ${partIds.length} parts updated from ${result.code.split("-").slice(0, 2).join("-")}…`,
    });
  }

  return (
    <section
      aria-labelledby="customizer-title"
      className="relative overflow-hidden rounded-[2rem] bg-ink p-5 text-white shadow-lift sm:p-7"
    >
      {/* Soft volt glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-volt/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-sky/10 blur-3xl"
      />

      <div className="relative">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="eyebrow flex items-center gap-2 text-volt">
              <span className="h-1.5 w-1.5 rounded-full bg-volt" aria-hidden="true" />
              Custom Studio
            </p>
            <h2 id="customizer-title" className="headline mt-2 text-3xl sm:text-4xl">
              Make it yours.
            </h2>
            <p className="mt-2 max-w-md text-[13px] leading-relaxed text-white/60">
              Pick a named part, choose a shade and watch the sneaker update live. Every combination gets its own
              shareable design code.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setFeedback(null);
                setShareNotice(null);
                onShuffle();
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3.5 text-xs font-semibold text-white transition hover:border-white/35 hover:bg-white/[0.12] active:scale-[0.97]"
            >
              <Wand2 size={14} strokeWidth={2.2} />
              Shuffle
            </button>
            <button
              type="button"
              onClick={() => {
                setFeedback(null);
                setShareNotice(null);
                onReset();
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3.5 text-xs font-semibold text-white transition hover:border-white/35 hover:bg-white/[0.12] active:scale-[0.97]"
            >
              <RotateCcw size={14} strokeWidth={2.2} />
              Reset
            </button>
          </div>
        </div>

        {/* Design code bar */}
        <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.055] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="eyebrow text-[10px] text-white/45">Your design code</p>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopyCode}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[11.5px] font-semibold transition active:scale-[0.97]",
                  copied === "code"
                    ? "bg-volt text-ink"
                    : "bg-white text-ink hover:bg-white/85",
                )}
                aria-label="Copy design code"
              >
                {copied === "code" ? <Check size={13} strokeWidth={2.8} /> : <Copy size={13} strokeWidth={2.4} />}
                {copied === "code" ? "Copied" : "Copy code"}
              </button>
              <button
                type="button"
                onClick={handleShareLink}
                aria-label="Copy shareable design link"
                title="Copy shareable link"
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-full transition active:scale-95",
                  copied === "link"
                    ? "bg-volt text-ink"
                    : "bg-white/10 text-white hover:bg-white/20",
                )}
              >
                {copied === "link" ? <Check size={14} strokeWidth={2.8} /> : <Share2 size={14} strokeWidth={2.2} />}
              </button>
              <button
                type="button"
                onClick={onToggleSave}
                aria-pressed={saved}
                aria-label={saved ? "Remove design from saved" : "Save design"}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[11.5px] font-semibold transition active:scale-[0.97]",
                  saved
                    ? "bg-volt text-ink"
                    : "bg-white/10 text-white hover:bg-white/20",
                )}
              >
                {saved ? (
                  <BookmarkCheck size={13.5} strokeWidth={2.4} />
                ) : (
                  <Bookmark size={13.5} strokeWidth={2.2} />
                )}
                {saved ? "Saved" : "Save"}
              </button>
            </div>
          </div>

          <div className="mt-2.5 flex items-center gap-3">
            <DesignBadge
              colors={badgeColors.map((color) => ({ hex: color.hex, weight: color.weight, label: color.label }))}
              size={44}
              ringColor="#1a1b1d"
            />
            <div className="min-w-0 flex-1">
              <code className="block break-all font-mono text-[13px] font-semibold leading-snug tracking-[-0.01em] text-volt">
                {designCode}
              </code>
              <p className="mt-1 text-[11px] leading-snug text-white/45">
                The circle&apos;s slices are sized by each part&apos;s share of the design.
              </p>
            </div>
          </div>

          <div aria-live="polite" className="empty:hidden">
            {shareNotice && (
              <p className="mt-2.5 flex items-start gap-1.5 border-t border-white/10 pt-2.5 text-[11.5px] leading-relaxed text-volt">
                <Check size={13} strokeWidth={2.6} className="mt-0.5 shrink-0" />
                {shareNotice}
              </p>
            )}
          </div>
        </div>

        {/* Part selector */}
        <div className="mt-5">
          <p className="eyebrow text-[10px] text-white/45">1 · Choose a part</p>
          <div
            role="group"
            aria-label="Choose a part to customize"
            className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4"
          >
            {product.customizableParts.map((part) => {
              const active = part.id === activePart.id;
              const hex = colors[part.id] ?? "#111111";
              return (
                <button
                  key={part.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectPart(part.id)}
                  className={cn(
                    "flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition active:scale-[0.98]",
                    active
                      ? "border-volt/80 bg-white/[0.1] text-white shadow-[0_0_0_1px_rgba(215,255,63,0.35)]"
                      : "border-white/10 bg-white/[0.04] text-white/70 hover:border-white/25 hover:text-white",
                  )}
                >
                  <span
                    className="h-5 w-5 shrink-0 rounded-full border border-white/30 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.08)]"
                    style={{ backgroundColor: hex }}
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-semibold leading-tight">{part.label}</span>
                    <span className="mt-0.5 block truncate text-[10.5px] text-white/40">
                      {Math.round(part.weight * 100)}%
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Palette */}
        <div className="mt-5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <p className="eyebrow text-[10px] text-white/45">2 · Pick a colour for {activePart.label}</p>
            <p className="text-xs font-medium text-white/75" aria-live="polite">
              {colorNameForHex(activeHex)}
            </p>
          </div>
          <div role="group" aria-label={`${activePart.label} colours`} className="mt-3 flex flex-wrap gap-2">
            {product.palette.map((hex) => {
              const active = activeHex === hex.toUpperCase();
              const name = colorNameForHex(hex);
              return (
                <button
                  key={hex}
                  type="button"
                  onClick={() => handlePick(activePart.id, hex)}
                  aria-pressed={active}
                  aria-label={`${name}${active ? " (selected)" : ""}`}
                  title={name}
                  className={cn(
                    "relative flex h-9 w-9 items-center justify-center rounded-full border border-white/25 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.06)] transition duration-150 hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt active:scale-95",
                    active && "ring-2 ring-white ring-offset-2 ring-offset-ink",
                  )}
                  style={{ backgroundColor: hex }}
                >
                  {active &&
                    (isLightColor(hex) ? (
                      <Check size={15} strokeWidth={3} className="text-ink" aria-hidden="true" />
                    ) : (
                      <Check size={15} strokeWidth={3} className="text-white" aria-hidden="true" />
                    ))}
                </button>
              );
            })}
          </div>
        </div>

        {/* Paste loader */}
        <form onSubmit={handleLoadCode} className="mt-5" noValidate>
          <label htmlFor="design-code-input" className="eyebrow block text-[10px] text-white/45">
            3 · Load a design code
          </label>
          <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
            <input
              id="design-code-input"
              name="designCode"
              type="text"
              value={codeInput}
              onChange={(event) => {
                setCodeInput(event.target.value);
                if (feedback) setFeedback(null);
              }}
              placeholder="Paste STR-8F2A-…"
              spellCheck={false}
              autoComplete="off"
              autoCapitalize="characters"
              className="h-11 min-w-0 flex-1 rounded-full border border-white/15 bg-white/[0.06] px-4 font-mono text-[12.5px] text-white outline-none transition placeholder:text-white/35 focus:border-volt/70 focus:bg-white/[0.1]"
              aria-invalid={feedback?.tone === "error"}
              aria-describedby="design-code-feedback"
            />
            <button
              type="submit"
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-volt px-5 text-sm font-semibold text-ink transition hover:bg-[#e3ff70] active:scale-[0.98]"
            >
              Load design
            </button>
          </div>
          <div id="design-code-feedback" aria-live="polite" className="mt-2 min-h-5">
            {feedback && (
              <p
                className={cn(
                  "flex items-start gap-1.5 text-xs leading-relaxed",
                  feedback.tone === "error" ? "text-rose-300" : "text-volt",
                )}
              >
                {feedback.tone === "error" ? (
                  <TriangleAlert size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
                ) : (
                  <Check size={13} strokeWidth={2.6} className="mt-0.5 shrink-0" aria-hidden="true" />
                )}
                {feedback.message}
              </p>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}
