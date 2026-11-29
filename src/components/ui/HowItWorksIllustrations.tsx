import React, { useEffect, useRef, useState } from 'react';
import AnimatedText from './AnimatedText';
import { observeOffscreenLoop, prefersReducedMotion } from '../../motion/scrollEngine';

export type StepId = '01' | '02' | '03' | '04';

interface StepIllustrationClusterProps {
  stepId: StepId;
  stepIndex: number;
  size?: 'compact' | 'card';
  shown?: boolean;
}

export const StepIllustrationCluster: React.FC<StepIllustrationClusterProps> = ({
  stepId,
  stepIndex,
  size = 'compact',
  shown: externalShown,
}) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [internalShown, setInternalShown] = useState<boolean>(() => prefersReducedMotion());

  const shown = externalShown ?? internalShown;
  const baseDelay = stepIndex * 70 + 250;
  const delayStyle = (offsetStep: number) =>
    ({ ['--hiw-delay' as string]: `${baseDelay + offsetStep * 80}ms` }) as React.CSSProperties;

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const cleanupOffscreen = observeOffscreenLoop(el);

    if (externalShown !== undefined || prefersReducedMotion()) {
      setInternalShown(true);
      return cleanupOffscreen;
    }

    if (typeof IntersectionObserver === 'undefined') {
      setInternalShown(true);
      return cleanupOffscreen;
    }

    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInternalShown(true);
          obs.disconnect();
        }
      },
      { rootMargin: '-6% 0px', threshold: 0.1 }
    );
    obs.observe(el);
    return () => {
      obs.disconnect();
      cleanupOffscreen();
    };
  }, [externalShown]);

  if (size === 'compact') {
    return (
      <div
        ref={rootRef}
        data-hiw-shown={shown ? 'true' : 'false'}
        aria-hidden="true"
        className="relative w-9 h-9 shrink-0 mt-0.5 select-none overflow-visible"
      >
        {/* Back tilted layered sheet */}
        <div
          style={delayStyle(0)}
          className="lx-hiw-piece absolute inset-0.5 rounded-xl bg-[var(--surface)] border border-[var(--line)] -rotate-6 shadow-[0_3px_10px_-3px_rgba(15,23,42,0.12)] dark:shadow-[0_4px_12px_-3px_rgba(0,0,0,0.5)]"
        />

        {/* Foreground floating white soft-shadow mini-card */}
        <div
          style={delayStyle(1)}
          className="lx-hiw-piece relative z-10 w-full h-full rounded-xl bg-white dark:bg-[var(--card)] border border-[var(--line)] shadow-[0_6px_16px_-4px_rgba(15,23,42,0.14)] dark:shadow-[0_8px_18px_-4px_rgba(0,0,0,0.6)] flex items-center justify-center p-1.5"
        >
          {stepId === '01' && (
            <svg viewBox="0 0 28 24" className="w-6 h-5" fill="none">
              {/* Car silhouette + request prompt pill */}
              <path
                d="M4 15.5h20l-1.5-4.5c-.4-1.2-1.4-2-2.6-2h-7.8c-1.2 0-2.2.8-2.6 2L8 12.5"
                stroke="var(--ink)"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.82"
              />
              <circle cx="8.5" cy="17.5" r="2" fill="var(--accent)" />
              <circle cx="19.5" cy="17.5" r="2" fill="var(--accent)" />
              <rect x="6" y="3" width="16" height="4" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="1" />
            </svg>
          )}

          {stepId === '02' && (
            <div className="w-full h-full flex flex-col justify-between px-0.5 py-0.5">
              <div className="flex items-end gap-[3px] h-3.5 justify-center">
                <span
                  style={delayStyle(1)}
                  className="lx-hiw-bar w-1 h-2 rounded-full bg-[var(--accent)]/45"
                />
                <span
                  style={delayStyle(2)}
                  className="lx-hiw-bar w-1 h-3 rounded-full bg-[var(--accent)]/75"
                />
                <span
                  style={delayStyle(3)}
                  className="lx-hiw-bar w-1 h-3.5 rounded-full bg-[var(--accent)]"
                />
              </div>
              <svg viewBox="0 0 24 8" className="w-full h-2" fill="none">
                <path
                  d="M4 4l3 2.5L13 1.5"
                  stroke="var(--accent)"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="lx-hiw-tick"
                  style={delayStyle(3)}
                />
                <line x1="15.5" y1="4.5" x2="21" y2="4.5" stroke="var(--ink)" strokeOpacity="0.28" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </div>
          )}

          {stepId === '03' && (
            <div className="w-full h-full flex flex-col justify-between p-0.5">
              <div className="flex items-center justify-between">
                <span className="h-1.5 w-3.5 rounded-full bg-[var(--accent)]" />
                <span className="h-1.5 w-2 rounded-full bg-[var(--ink)]/20" />
              </div>
              <div className="space-y-1">
                <div className="h-[3px] w-full rounded-full bg-[var(--ink)]/18" />
                <div className="h-[3px] w-4/5 rounded-full bg-[var(--accent)]/40" />
              </div>
              <div className="h-2 w-full rounded bg-[var(--accent-soft)] border border-[var(--accent)]/30" />
            </div>
          )}

          {stepId === '04' && (
            <svg viewBox="0 0 28 24" className="w-6 h-5" fill="none">
              <path
                d="M4 17C8 10 15 15 22 6"
                stroke="var(--accent)"
                strokeWidth="1.6"
                strokeLinecap="round"
                className="lx-hiw-tick"
                style={delayStyle(2)}
              />
              <circle cx="4.5" cy="17" r="2.1" fill="var(--ink)" fillOpacity="0.7" />
              <circle cx="22" cy="6" r="2.4" fill="var(--accent)" />
              <rect x="10" y="13.5" width="7" height="4.5" rx="1" stroke="var(--ink)" strokeOpacity="0.6" strokeWidth="1.2" fill="var(--surface)" />
            </svg>
          )}
        </div>

        {/* Small floating accent badge with overshoot pop & idle float */}
        <div className="lx-hiw-float absolute -top-1.5 -right-1.5 z-20">
          <div
            style={delayStyle(2)}
            className="lx-hiw-badge w-4 h-4 rounded-full bg-[var(--accent)] text-[var(--accent-ink)] flex items-center justify-center shadow-[0_3px_10px_rgba(43,89,255,0.45)] ring-2 ring-white dark:ring-[var(--card)]"
          >
            {stepId === '01' && (
              <svg viewBox="0 0 12 12" className="w-2.5 h-2.5" fill="none">
                <path d="M2 6h8M6 2v8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            )}
            {stepId === '02' && (
              <svg viewBox="0 0 12 12" className="w-2.5 h-2.5" fill="none">
                <path d="M2.5 6.2L5 8.6L9.5 3.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
            {stepId === '03' && (
              <svg viewBox="0 0 12 12" className="w-2.5 h-2.5" fill="none">
                <rect x="2" y="3.2" width="8" height="5.6" rx="1.2" stroke="currentColor" strokeWidth="1.3" />
                <line x1="2" y1="5.2" x2="10" y2="5.2" stroke="currentColor" strokeWidth="1.2" />
              </svg>
            )}
            {stepId === '04' && (
              <svg viewBox="0 0 12 12" className="w-2.5 h-2.5" fill="none">
                <path d="M6 2.2C4.3 2.2 3 3.5 3 5.2c0 2.1 3 4.8 3 4.8s3-2.7 3-4.8c0-1.7-1.3-3-3-3Z" stroke="currentColor" strokeWidth="1.3" />
                <circle cx="6" cy="5.1" r="1" fill="currentColor" />
              </svg>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Rich card-sized cluster used on /how-it-works/ (locked height 167px to preserve exact baseline card height)
  return (
    <div
      ref={rootRef}
      data-hiw-shown={shown ? 'true' : 'false'}
      aria-hidden="true"
      className="relative w-full h-[167px] rounded-2xl border border-[var(--line)] bg-[var(--surface)]/75 p-3.5 overflow-hidden select-none flex items-center justify-center"
    >
      {stepId === '01' && (
        <div className="relative w-full h-full flex items-center justify-center">
          {/* Secondary tilted auction chip */}
          <div
            style={delayStyle(0)}
            className="lx-hiw-piece absolute top-1.5 left-1.5 -rotate-3 rounded-xl bg-white dark:bg-[var(--card)] border border-[var(--line)] px-2.5 py-1.5 shadow-[0_8px_20px_-8px_rgba(15,23,42,0.14)] dark:shadow-lg"
          >
            <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-[var(--accent)]">
              Copart · IAAI
            </span>
          </div>

          {/* Primary floating request card */}
          <div
            style={delayStyle(1)}
            className="lx-hiw-piece relative z-10 w-[88%] rounded-2xl bg-white dark:bg-[var(--card)] border border-[var(--line)] p-3 shadow-[0_14px_30px_-10px_rgba(15,23,42,0.14)] dark:shadow-[0_14px_30px_-10px_rgba(0,0,0,0.55)] mt-4"
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <svg viewBox="0 0 64 26" className="w-14 h-6" fill="none">
                <path
                  d="M6 19h52l-3.5-8.5c-1-2.5-3.2-4-5.8-4H24c-2.6 0-4.8 1.5-6 4L14 13.5l-6 1.5c-1.4.4-2 1.6-2 4Z"
                  stroke="var(--ink)"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="17.5" cy="19.5" r="3.4" fill="white" stroke="var(--accent)" strokeWidth="2" />
                <circle cx="47.5" cy="19.5" r="3.4" fill="white" stroke="var(--accent)" strokeWidth="2" />
              </svg>
              <span className="px-2.5 py-1 rounded-full bg-[var(--accent)] text-[var(--accent-ink)] font-mono text-[9px] font-bold uppercase tracking-wider">
                Submit
              </span>
            </div>
            <div className="space-y-1.5">
              <div className="h-2 w-4/5 rounded-full bg-[var(--surface)] border border-[var(--line)]" />
              <div className="h-2 w-3/5 rounded-full bg-[var(--accent-soft)]" />
            </div>
          </div>

          {/* Floating badge */}
          <div className="lx-hiw-float absolute top-2 right-2 z-20">
            <div
              style={delayStyle(2)}
              className="lx-hiw-badge w-8 h-8 rounded-full bg-[var(--accent)] text-[var(--accent-ink)] flex items-center justify-center shadow-[0_6px_16px_rgba(43,89,255,0.4)] ring-2 ring-white dark:ring-[var(--card)]"
            >
              <svg viewBox="0 0 16 16" className="w-4 h-4" fill="none">
                <circle cx="7" cy="7" r="4.2" stroke="currentColor" strokeWidth="1.6" />
                <path d="M10.4 10.4L13.5 13.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </div>
          </div>
        </div>
      )}

      {stepId === '02' && (
        <div className="relative w-full h-full flex items-center justify-center">
          <div
            style={delayStyle(0)}
            className="lx-hiw-piece relative z-10 w-[90%] rounded-2xl bg-white dark:bg-[var(--card)] border border-[var(--line)] p-3 shadow-[0_14px_30px_-10px_rgba(15,23,42,0.14)] dark:shadow-[0_14px_30px_-10px_rgba(0,0,0,0.55)]"
          >
            <div className="flex items-center justify-between mb-2.5">
              <div>
                <span className="font-mono text-[9px] uppercase tracking-wider text-[var(--ink-2)] block">
                  Checklist
                </span>
                <span className="font-serif text-base text-[var(--ink)] font-normal">
                  <AnimatedText text="150+" variant="zoom-reveal" delay={baseDelay + 120} /> Points
                </span>
              </div>
              <div className="flex items-end gap-1 h-8 px-2 py-1 rounded-xl bg-[var(--surface)] border border-[var(--line)]">
                <span style={delayStyle(1)} className="lx-hiw-bar w-1.5 h-3.5 rounded-full bg-[var(--accent)]/45" />
                <span style={delayStyle(2)} className="lx-hiw-bar w-1.5 h-5 rounded-full bg-[var(--accent)]/75" />
                <span style={delayStyle(3)} className="lx-hiw-bar w-1.5 h-6 rounded-full bg-[var(--accent)]" />
              </div>
            </div>

            <div className="space-y-1.5">
              {['Engine & Compression', 'Title & VIN History'].map((row, idx) => (
                <div key={row} className="flex items-center gap-2 text-[10px] font-mono text-[var(--ink-2)]">
                  <svg viewBox="0 0 14 14" className="w-3.5 h-3.5 shrink-0" fill="none">
                    <circle cx="7" cy="7" r="6" fill="var(--accent-soft)" />
                    <path
                      d="M4 7.2L6.1 9.2L10.2 5"
                      stroke="var(--accent)"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="lx-hiw-tick"
                      style={delayStyle(idx + 2)}
                    />
                  </svg>
                  <span className="truncate">{row}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lx-hiw-float absolute top-2 right-2 z-20">
            <div
              style={delayStyle(3)}
              className="lx-hiw-badge w-8 h-8 rounded-full bg-[var(--accent)] text-[var(--accent-ink)] flex items-center justify-center shadow-[0_6px_16px_rgba(43,89,255,0.4)] ring-2 ring-white dark:ring-[var(--card)]"
            >
              <svg viewBox="0 0 16 16" className="w-4 h-4" fill="none">
                <path d="M8 2L13 4.2V7.8C13 11 10.8 13.4 8 14.2C5.2 13.4 3 11 3 7.8V4.2L8 2Z" stroke="currentColor" strokeWidth="1.5" />
                <path d="M5.6 8.2L7.3 9.8L10.6 6.4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        </div>
      )}

      {stepId === '03' && (
        <div className="relative w-full h-full flex items-center justify-center">
          {/* Layered background compliance receipt */}
          <div
            style={delayStyle(0)}
            className="lx-hiw-piece absolute bottom-2 right-2 w-24 rounded-xl bg-white dark:bg-[var(--card)] border border-[var(--line)] p-2 rotate-3 shadow-md"
          >
            <div className="text-[9px] font-mono text-[var(--accent)] font-bold uppercase">Cleared</div>
            <div className="h-1.5 w-full rounded bg-[var(--surface)] mt-1" />
          </div>

          <div
            style={delayStyle(1)}
            className="lx-hiw-piece relative z-10 w-[88%] rounded-2xl bg-white dark:bg-[var(--card)] border border-[var(--line)] p-3 shadow-[0_14px_30px_-10px_rgba(15,23,42,0.14)] dark:shadow-[0_14px_30px_-10px_rgba(0,0,0,0.55)] -mt-2"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="font-mono text-[9px] uppercase tracking-wider text-[var(--ink-2)]">
                Milestone Plan
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] font-mono text-[9px] font-bold">
                Title &amp; Duty
              </span>
            </div>
            <div className="flex items-center gap-2 mb-2">
              <span className="font-serif text-base text-[var(--ink)]">
                <AnimatedText text="2–4" variant="zoom-reveal" delay={baseDelay + 140} /> Stages
              </span>
              <span className="text-[10px] font-mono text-[var(--ink-2)]">Flexible</span>
            </div>
            <div className="flex gap-1.5 h-2">
              <span style={delayStyle(1)} className="lx-hiw-bar flex-1 rounded-full bg-[var(--accent)]" />
              <span style={delayStyle(2)} className="lx-hiw-bar flex-1 rounded-full bg-[var(--accent)]/60" />
              <span style={delayStyle(3)} className="lx-hiw-bar flex-1 rounded-full bg-[var(--accent)]/30" />
            </div>
          </div>

          <div className="lx-hiw-float absolute top-2 right-2 z-20">
            <div
              style={delayStyle(2)}
              className="lx-hiw-badge w-8 h-8 rounded-full bg-[var(--accent)] text-[var(--accent-ink)] flex items-center justify-center shadow-[0_6px_16px_rgba(43,89,255,0.4)] ring-2 ring-white dark:ring-[var(--card)]"
            >
              <svg viewBox="0 0 16 16" className="w-4 h-4" fill="none">
                <rect x="2.2" y="4" width="11.6" height="8" rx="1.6" stroke="currentColor" strokeWidth="1.5" />
                <line x1="2.2" y1="6.8" x2="13.8" y2="6.8" stroke="currentColor" strokeWidth="1.4" />
              </svg>
            </div>
          </div>
        </div>
      )}

      {stepId === '04' && (
        <div className="relative w-full h-full flex items-center justify-center">
          <div
            style={delayStyle(0)}
            className="lx-hiw-piece relative z-10 w-[90%] rounded-2xl bg-white dark:bg-[var(--card)] border border-[var(--line)] p-3 shadow-[0_14px_30px_-10px_rgba(15,23,42,0.14)] dark:shadow-[0_14px_30px_-10px_rgba(0,0,0,0.55)]"
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-mono text-[9px] uppercase tracking-wider text-[var(--ink-2)]">
                CA / US → Lagos
              </span>
              <span className="font-mono text-[9px] font-bold text-[var(--accent)]">
                <AnimatedText text="98%" variant="zoom-reveal" delay={baseDelay + 140} /> On-Time
              </span>
            </div>

            <svg viewBox="0 0 160 54" className="w-full h-14" fill="none">
              <path
                d="M14 40C48 14 96 44 142 14"
                stroke="color-mix(in srgb, var(--ink) 22%, transparent)"
                strokeWidth="2"
                strokeDasharray="3 4"
                strokeLinecap="round"
              />
              <path
                d="M14 40C48 14 96 44 142 14"
                stroke="var(--accent)"
                strokeWidth="2.2"
                strokeLinecap="round"
                className="lx-hiw-tick"
                style={{ ...delayStyle(2), strokeDasharray: 180, strokeDashoffset: shown ? 0 : 180 }}
              />
              {/* Origin depot node */}
              <circle cx="14" cy="40" r="4" fill="var(--surface)" stroke="var(--ink)" strokeWidth="1.8" />
              {/* Container silhouette mid-route */}
              <rect x="64" y="21" width="24" height="14" rx="2.5" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="1.4" />
              <line x1="70" y1="24" x2="70" y2="32" stroke="var(--accent)" strokeWidth="1.2" />
              <line x1="76" y1="24" x2="76" y2="32" stroke="var(--accent)" strokeWidth="1.2" />
              <line x1="82" y1="24" x2="82" y2="32" stroke="var(--accent)" strokeWidth="1.2" />
              {/* Destination pin */}
              <circle cx="142" cy="14" r="4.5" fill="var(--accent)" />
            </svg>
          </div>

          <div className="lx-hiw-float absolute top-2 right-2 z-20">
            <div
              style={delayStyle(3)}
              className="lx-hiw-badge px-2.5 h-6 rounded-full bg-[var(--accent)] text-[var(--accent-ink)] font-mono text-[9px] font-bold uppercase tracking-wider flex items-center justify-center shadow-[0_6px_16px_rgba(43,89,255,0.4)] ring-2 ring-white dark:ring-[var(--card)]"
            >
              Live Track
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface StepConnectorSvgProps {
  containerRef: React.RefObject<HTMLDivElement | null>;
  anchorRefs: React.MutableRefObject<(HTMLElement | null)[]>;
  stepCount: number;
  shown: boolean;
}

export const StepConnectorSvg: React.FC<StepConnectorSvgProps> = ({
  containerRef,
  anchorRefs,
  stepCount,
  shown,
}) => {
  const [paths, setPaths] = useState<string[]>([]);
  const [size, setSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const reduced = prefersReducedMotion();

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const measure = () => {
      const cw = container.offsetWidth;
      const ch = container.offsetHeight;
      if (cw <= 0 || ch <= 0) return;

      const cRect = container.getBoundingClientRect();
      const pts: { x: number; y: number; w: number; h: number; left: number; top: number; right: number; bottom: number }[] = [];

      for (let i = 0; i < stepCount; i++) {
        const el = anchorRefs.current[i];
        if (!el) continue;

        let left = 0;
        let top = 0;
        let cur: HTMLElement | null = el;
        while (cur && cur !== container) {
          left += cur.offsetLeft;
          top += cur.offsetTop;
          cur = cur.offsetParent as HTMLElement | null;
        }

        let w = el.offsetWidth;
        let h = el.offsetHeight;
        if (cur !== container) {
          const r = el.getBoundingClientRect();
          left = r.left - cRect.left;
          top = r.top - cRect.top;
          w = r.width;
          h = r.height;
        }

        pts.push({
          left,
          top,
          right: left + w,
          bottom: top + h,
          w,
          h,
          x: left + w / 2,
          y: top + h / 2,
        });
      }

      if (pts.length < 2) {
        setPaths([]);
        return;
      }

      const nextPaths: string[] = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const sameRow = Math.abs(a.y - b.y) < Math.min(a.h, b.h) * 0.55;

        if (sameRow) {
          // Horizontal gentle S-curve weaving from card edge across the grid gap
          const startX = a.right - Math.min(18, a.w * 0.1);
          const endX = b.left + Math.min(18, b.w * 0.1);
          const yA = a.top + Math.round(a.h * 0.45);
          const yB = b.top + Math.round(b.h * 0.45);
          const dx = endX - startX;
          const wave = i % 2 === 0 ? -16 : 16;
          const cp1x = startX + dx * 0.42;
          const cp2x = startX + dx * 0.58;
          nextPaths.push(
            `M ${startX.toFixed(1)} ${yA.toFixed(1)} C ${cp1x.toFixed(1)} ${(yA + wave).toFixed(1)}, ${cp2x.toFixed(1)} ${(yB - wave).toFixed(1)}, ${endX.toFixed(1)} ${yB.toFixed(1)}`
          );
        } else {
          // Stacked / row-wrapped alternating left/right S-curve
          const startX = a.x;
          const startY = a.bottom - 4;
          const endX = b.x;
          const endY = b.top + 4;
          const midY = (startY + endY) / 2;
          const curveDir = i % 2 === 0 ? 1 : -1;
          const sweepX = Math.min(48, Math.max(24, cw * 0.12)) * curveDir;
          nextPaths.push(
            `M ${startX.toFixed(1)} ${startY.toFixed(1)} C ${(startX + sweepX).toFixed(1)} ${midY.toFixed(1)}, ${(endX - sweepX).toFixed(1)} ${midY.toFixed(1)}, ${endX.toFixed(1)} ${endY.toFixed(1)}`
          );
        }
      }

      setSize({ w: Math.round(cw), h: Math.round(ch) });
      setPaths(nextPaths);
    };

    const rafMeasure = () => window.requestAnimationFrame(measure);
    measure();
    const timer = window.setTimeout(measure, 380);

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(rafMeasure) : null;
    ro?.observe(container);
    for (let i = 0; i < stepCount; i++) {
      const el = anchorRefs.current[i];
      if (el) ro?.observe(el);
    }
    window.addEventListener('resize', rafMeasure, { passive: true });

    return () => {
      window.clearTimeout(timer);
      ro?.disconnect();
      window.removeEventListener('resize', rafMeasure);
    };
  }, [containerRef, anchorRefs, stepCount, shown]);

  if (paths.length === 0 || size.w <= 0 || size.h <= 0) return null;

  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${size.w} ${size.h}`}
      data-shown={shown || reduced ? 'true' : 'false'}
      className="lx-hiw-connector pointer-events-none absolute inset-0 z-0 w-full h-full overflow-visible"
      fill="none"
    >
      {paths.map((d, idx) => (
        <path
          key={idx}
          d={d}
          vectorEffect="non-scaling-stroke"
          strokeLinecap="round"
          strokeDasharray="1.5 6.5"
          strokeWidth="1.75"
          stroke="color-mix(in srgb, var(--ink) 35%, transparent)"
        />
      ))}
    </svg>
  );
};
