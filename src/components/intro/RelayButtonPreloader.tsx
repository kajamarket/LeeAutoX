import { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  MotionConfig,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'motion/react';
import { Check } from 'lucide-react';
import GraffitiLayer from '../ui/GraffitiLayer';
import { useTheme } from '../../context/ThemeContext';
import { useInventory } from '../../context/InventoryContext';
import { useReviews } from '../../context/ReviewsContext';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import {
  getActiveAuctionFetchCount,
  subscribeAuctionFetchCount,
} from '../../services/auctionService';

type PreloaderStage = 'idle' | 'syncing' | 'synced';

interface RelayButtonPreloaderProps {
  onComplete: () => void;
}

const HERO_CAR_SRC = '/media/exterior-polished.png';
const IDLE_HOLD_MS = 420;
const MIN_VISIBLE_MS = 850;
const HARD_TIMEOUT_MS = 8000;
const POST_FILL_HOLD_MS = 160;
const SYNCED_HOLD_MS = 620;
const EXIT_FADE_MS = 480;

function decodeAssetImage(src: string): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') {
      resolve();
      return;
    }
    const img = new Image();
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    const timer = window.setTimeout(done, 4500);
    const finish = () => {
      window.clearTimeout(timer);
      if (typeof img.decode === 'function') {
        img.decode().then(done).catch(done);
      } else {
        done();
      }
    };
    img.onload = finish;
    img.onerror = finish;
    img.src = src;
    if (img.complete) {
      finish();
    }
  });
}

function waitDomImage(img: HTMLImageElement): Promise<void> {
  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    const timer = window.setTimeout(done, 4500);
    const onDone = () => {
      window.clearTimeout(timer);
      if (typeof img.decode === 'function') {
        img.decode().then(done).catch(done);
      } else {
        done();
      }
    };
    if (img.complete) {
      onDone();
      return;
    }
    img.addEventListener('load', onDone, { once: true });
    img.addEventListener('error', onDone, { once: true });
  });
}

export default function RelayButtonPreloader({ onComplete }: RelayButtonPreloaderProps) {
  const prefersReduced = useReducedMotion();
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const { settingsLoaded } = useSiteSettings();
  const { isSyncing } = useInventory();
  const { initialReviewsLoaded } = useReviews();

  const [stage, setStage] = useState<PreloaderStage>('idle');
  const [stageLabel, setStageLabel] = useState<string>('Loading site');
  const [displayPct, setDisplayPct] = useState<number>(0);
  const [announcement, setAnnouncement] = useState<string>('');
  const [isFadingOut, setIsFadingOut] = useState<boolean>(false);

  const stageRef = useRef<PreloaderStage>(stage);
  stageRef.current = stage;

  const progressMv = useMotionValue(0);
  const trackTransform = useTransform(
    progressMv,
    (v) => `translateX(${Math.max(-100, Math.min(0, v - 100)).toFixed(2)}%)`
  );

  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const mountedAtRef = useRef<number>(
    typeof performance !== 'undefined' ? performance.now() : Date.now()
  );
  const finishedRef = useRef<boolean>(false);
  const maxTargetRef = useRef<number>(0);
  const lastAnnouncedStepRef = useRef<number>(0);

  // Track reactive readiness from contexts & auction service
  const signalsRef = useRef({
    domDone: typeof document !== 'undefined' ? document.readyState !== 'loading' : true,
    fontsDone: false,
    imagesRatio: 0,
    imagesDone: false,
    settingsDone: settingsLoaded,
    inventoryDone: !isSyncing,
    reviewsDone: initialReviewsLoaded,
    auctionDone: getActiveAuctionFetchCount() === 0,
    windowLoadDone: typeof document !== 'undefined' ? document.readyState === 'complete' : true,
    timedOut: false,
  });

  // Keep reactive context states synced cleanly
  useEffect(() => {
    signalsRef.current.settingsDone = settingsLoaded;
    signalsRef.current.inventoryDone = !isSyncing;
    signalsRef.current.reviewsDone = initialReviewsLoaded;
  }, [settingsLoaded, isSyncing, initialReviewsLoaded]);

  // Sync rounded integer display + 25% milestone polite screen-reader announcements
  useEffect(() => {
    const unsub = progressMv.on('change', (latest) => {
      const clamped = Math.max(0, Math.min(100, Math.round(latest)));
      setDisplayPct((prev) => (clamped > prev ? clamped : prev));
      const milestone = Math.floor(clamped / 25) * 25;
      if (milestone >= 25 && milestone > lastAnnouncedStepRef.current) {
        lastAnnouncedStepRef.current = milestone;
        setAnnouncement(`Loading ${milestone} percent`);
      }
    });
    return unsub;
  }, [progressMv]);

  // Transition idle -> syncing cleanly before progress bar finishes
  useEffect(() => {
    const delay = prefersReduced ? 120 : IDLE_HOLD_MS;
    const id = window.setTimeout(() => {
      setStage((prev) => (prev === 'idle' ? 'syncing' : prev));
    }, delay);
    return () => window.clearTimeout(id);
  }, [prefersReduced]);

  // Subscribe to real DOM, fonts, above-the-fold images, auction requests, window load & hard ceiling
  useEffect(() => {
    let active = true;

    const onDomReady = () => {
      if (active) signalsRef.current.domDone = true;
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', onDomReady, { once: true });
    } else {
      signalsRef.current.domDone = true;
    }

    const onWindowLoad = () => {
      if (active) signalsRef.current.windowLoadDone = true;
    };
    if (document.readyState === 'complete') {
      signalsRef.current.windowLoadDone = true;
    } else {
      window.addEventListener('load', onWindowLoad, { once: true });
    }

    // Track fonts
    const fontsPromise =
      typeof document !== 'undefined' && document.fonts?.ready
        ? document.fonts.ready.catch(() => undefined)
        : Promise.resolve();
    void fontsPromise.then(() => {
      if (active) signalsRef.current.fontsDone = true;
    });

    // Track auctionService active fetches (settles cleanly even if initial tab load triggered live fetch)
    let sawAuctionFetch = getActiveAuctionFetchCount() > 0;
    signalsRef.current.auctionDone = !sawAuctionFetch;
    let auctionIdleTimer: number | null = null;
    const unsubAuction = subscribeAuctionFetchCount((pending) => {
      if (!active) return;
      if (pending > 0) {
        sawAuctionFetch = true;
        if (auctionIdleTimer !== null) {
          window.clearTimeout(auctionIdleTimer);
          auctionIdleTimer = null;
        }
        signalsRef.current.auctionDone = false;
      } else if (sawAuctionFetch) {
        signalsRef.current.auctionDone = true;
      }
    });
    // Grace window in case auction effect kicks off right after initial render
    auctionIdleTimer = window.setTimeout(() => {
      if (active && getActiveAuctionFetchCount() === 0) {
        signalsRef.current.auctionDone = true;
      }
    }, 350);

    // Track above-the-fold images + explicit exterior hero asset decode
    const aboveFoldPromises: Promise<void>[] = [decodeAssetImage(HERO_CAR_SRC)];
    const domCandidates = Array.from(
      document.querySelectorAll<HTMLImageElement>('header img, main section:first-of-type img')
    );
    const seenSrc = new Set<string>([HERO_CAR_SRC]);
    for (const imgEl of domCandidates) {
      const src = imgEl.currentSrc || imgEl.getAttribute('src') || '';
      if (src && !seenSrc.has(src)) {
        seenSrc.add(src);
        aboveFoldPromises.push(waitDomImage(imgEl));
      }
    }

    const totalImgs = aboveFoldPromises.length;
    let loadedImgs = 0;
    aboveFoldPromises.forEach((p) => {
      void p.then(() => {
        if (!active) return;
        loadedImgs += 1;
        signalsRef.current.imagesRatio = Math.min(1, loadedImgs / totalImgs);
        if (loadedImgs >= totalImgs) {
          signalsRef.current.imagesDone = true;
        }
      });
    });

    // Hard ceiling so slow/stalled connections still complete smoothly to 100%
    const hardTimeoutId = window.setTimeout(() => {
      if (active) {
        signalsRef.current.timedOut = true;
      }
    }, HARD_TIMEOUT_MS);

    return () => {
      active = false;
      document.removeEventListener('DOMContentLoaded', onDomReady);
      window.removeEventListener('load', onWindowLoad);
      unsubAuction();
      if (auctionIdleTimer !== null) window.clearTimeout(auctionIdleTimer);
      window.clearTimeout(hardTimeoutId);
    };
  }, []);

  // Weighted progress loop -> reach 100% smoothly -> 'synced' badge -> exit fade -> onComplete
  useEffect(() => {
    let active = true;
    let currentAnim: ReturnType<typeof animate> | null = null;
    let holdTimer: number | null = null;
    let fadeTimer: number | null = null;

    const intervalId = window.setInterval(() => {
      if (!active || finishedRef.current) return;

      const s = signalsRef.current;
      const elapsed =
        (typeof performance !== 'undefined' ? performance.now() : Date.now()) - mountedAtRef.current;

      const dataParts = [s.settingsDone, s.inventoryDone, s.reviewsDone, s.auctionDone];
      const dataRatio = dataParts.filter(Boolean).length / dataParts.length;
      const dataDone = dataRatio >= 1;

      const allReady =
        s.timedOut ||
        (s.domDone && s.fontsDone && s.imagesDone && dataDone && s.windowLoadDone);

      // Determine honest stage label from the primary pending bucket
      if (!s.fontsDone) {
        setStageLabel('Loading fonts');
      } else if (!s.imagesDone) {
        setStageLabel('Loading images');
      } else if (!dataDone) {
        setStageLabel('Loading content');
      } else {
        setStageLabel('Loading site');
      }

      const rawWeighted =
        (s.domDone ? 10 : 4) +
        (s.fontsDone ? 15 : 3) +
        s.imagesRatio * 40 +
        dataRatio * 25 +
        (s.windowLoadDone ? 10 : 0);

      let target = Math.min(95, rawWeighted);

      // Gentle creep toward max 95% only while waiting for stragglers after most work is loaded
      if (!allReady && maxTargetRef.current >= 70 && target <= maxTargetRef.current) {
        target = Math.min(95, maxTargetRef.current + 0.65);
      }

      const canFinish =
        allReady && elapsed >= MIN_VISIBLE_MS && stageRef.current === 'syncing';
      if (canFinish) {
        target = 100;
      }

      const monotonicTarget = Math.max(maxTargetRef.current, target);
      maxTargetRef.current = monotonicTarget;

      currentAnim?.stop();
      const fillDuration = prefersReduced ? 0.1 : canFinish ? 0.28 : 0.28;
      currentAnim = animate(progressMv, monotonicTarget, {
        duration: fillDuration,
        ease: [0.16, 1, 0.3, 1],
      });

      if (canFinish && !finishedRef.current) {
        finishedRef.current = true;
        window.clearInterval(intervalId);

        const postFillDelay = prefersReduced ? 60 : POST_FILL_HOLD_MS;
        const syncedHold = prefersReduced ? 240 : SYNCED_HOLD_MS;
        const exitFade = prefersReduced ? 180 : EXIT_FADE_MS;

        // Guarantee progress bar visually finishes reaching 100% before transitioning to 'synced'
        void Promise.resolve(currentAnim.finished).then(() => {
          if (!active) return;
          progressMv.set(100);
          setDisplayPct(100);
          setAnnouncement('Loading 100 percent');

          holdTimer = window.setTimeout(() => {
            if (!active) return;
            setStage('synced');

            holdTimer = window.setTimeout(() => {
              if (!active) return;
              setIsFadingOut(true);

              fadeTimer = window.setTimeout(() => {
                if (active) {
                  onCompleteRef.current();
                }
              }, exitFade);
            }, syncedHold);
          }, postFillDelay);
        });
      }
    }, 90);

    return () => {
      active = false;
      window.clearInterval(intervalId);
      currentAnim?.stop();
      if (holdTimer !== null) window.clearTimeout(holdTimer);
      if (fadeTimer !== null) window.clearTimeout(fadeTimer);
    };
  }, [prefersReduced, progressMv]);

  const springContainer = prefersReduced
    ? { duration: 0.08 }
    : { type: 'spring' as const, stiffness: 380, damping: 28, mass: 0.9 };

  const springContent = prefersReduced
    ? { duration: 0.08 }
    : { type: 'spring' as const, stiffness: 380, damping: 28 };

  const isSyncingStage = stage === 'syncing';
  const isSyncedStage = stage === 'synced';

  // Dual-theme surface styling aligned with LeeAutoX tokens
  const pillStyle: React.CSSProperties = isDark
    ? {
        minWidth: isSyncingStage ? 216 : 176,
        height: isSyncingStage ? 52 : 44,
        paddingLeft: isSyncingStage ? 18 : 20,
        paddingRight: isSyncingStage ? 18 : 20,
        backgroundColor: isSyncingStage
          ? '#0D0E12'
          : isSyncedStage
          ? 'rgba(22, 22, 27, 0.96)'
          : 'rgba(255, 255, 255, 0.065)',
        borderWidth: 1,
        borderStyle: 'solid',
        borderColor: isSyncingStage
          ? 'rgba(255, 255, 255, 0.11)'
          : isSyncedStage
          ? 'color-mix(in srgb, var(--accent) 45%, rgba(255, 255, 255, 0.14))'
          : 'rgba(255, 255, 255, 0.14)',
        boxShadow: isSyncingStage
          ? 'inset 0 2px 7px rgba(0, 0, 0, 0.78), inset 0 1px 0 rgba(255, 255, 255, 0.04)'
          : 'inset 0 1px 0 rgba(255, 255, 255, 0.13), 0 12px 30px -10px rgba(0, 0, 0, 0.7)',
        color: '#F8FAFC',
      }
    : {
        minWidth: isSyncingStage ? 216 : 176,
        height: isSyncingStage ? 52 : 44,
        paddingLeft: isSyncingStage ? 18 : 20,
        paddingRight: isSyncingStage ? 18 : 20,
        backgroundColor: isSyncingStage
          ? '#F1F5F9'
          : isSyncedStage
          ? '#FFFFFF'
          : '#F8FAFC',
        borderWidth: 1,
        borderStyle: 'solid',
        borderColor: isSyncingStage
          ? 'rgba(15, 23, 42, 0.14)'
          : isSyncedStage
          ? 'color-mix(in srgb, var(--accent) 42%, rgba(15, 23, 42, 0.14))'
          : 'rgba(15, 23, 42, 0.12)',
        boxShadow: isSyncingStage
          ? 'inset 0 2px 6px rgba(15, 23, 42, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.85), 0 8px 24px -10px rgba(15, 23, 42, 0.1)'
          : isSyncedStage
          ? 'inset 0 1px 0 rgba(255, 255, 255, 1), 0 14px 32px -10px rgba(43, 89, 255, 0.18)'
          : 'inset 0 1px 0 rgba(255, 255, 255, 0.95), 0 12px 30px -10px rgba(15, 23, 42, 0.12)',
        color: '#0F172A',
      };

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        initial={{ opacity: 1 }}
        animate={{ opacity: isFadingOut ? 0 : 1 }}
        transition={{
          duration: prefersReduced ? 0.18 : EXIT_FADE_MS / 1000,
          ease: [0.16, 1, 0.3, 1],
        }}
        className={`fixed inset-0 z-[9999] overflow-hidden flex items-center justify-center select-none ${
          isDark ? 'bg-[#09090B] text-[#F8FAFC]' : 'bg-[#FFFFFF] text-[#0F172A]'
        } ${isFadingOut ? 'pointer-events-none' : ''}`}
      >
        {/* Subtle ambient radial studio glow adapted per active theme */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: isDark
              ? 'radial-gradient(ellipse 65% 50% at 50% 48%, rgba(77, 116, 255, 0.08) 0%, transparent 72%)'
              : 'radial-gradient(ellipse 65% 50% at 50% 48%, rgba(43, 89, 255, 0.05) 0%, transparent 72%)',
          }}
        />

        {/* Adaptive graffiti layer: dark ink in light mode, white ink in dark mode */}
        <GraffitiLayer
          variant="footer"
          surface="adaptive"
          brand="LEEAUTOX"
          words={['LEEAUTOX', 'VEHICLES']}
          year="2024"
        />

        {/* Fixed-height centered wrapper sized to tallest state (zero layout shift) */}
        <div className="relative z-10 h-[56px] min-w-[176px] flex items-center justify-center px-4">
          <motion.button
            type="button"
            disabled
            tabIndex={-1}
            aria-disabled="true"
            role="progressbar"
            aria-label="Loading LeeAutoX"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={isSyncedStage ? 100 : displayPct}
            aria-busy={!isSyncedStage}
            layout
            transition={springContainer}
            className="pointer-events-none select-none outline-none font-sans text-[13.5px] font-medium tracking-[-0.01em] rounded-full inline-flex items-center justify-center overflow-hidden"
            style={pillStyle}
          >
            <AnimatePresence mode="popLayout" initial={false}>
              {stage === 'idle' && (
                <motion.span
                  key="relay-idle"
                  initial={{ y: 14, opacity: 0, filter: 'blur(3px)' }}
                  animate={{ y: 0, opacity: 1, filter: 'blur(0px)' }}
                  exit={{ y: -22, opacity: 0, filter: 'blur(3px)' }}
                  transition={springContent}
                  className="whitespace-nowrap leading-none text-[#0F172A] dark:text-[#F8FAFC]"
                >
                  Preparing site
                </motion.span>
              )}

              {stage === 'syncing' && (
                <motion.div
                  key="relay-syncing"
                  initial={{ y: 22, opacity: 0, filter: 'blur(3px)' }}
                  animate={{ y: 0, opacity: 1, filter: 'blur(0px)' }}
                  exit={{ y: -22, opacity: 0, filter: 'blur(3px)' }}
                  transition={springContent}
                  className="w-full flex flex-col justify-center gap-1.5"
                >
                  <div className="flex items-center justify-between gap-4 leading-none">
                    <span className="whitespace-nowrap text-[#0F172A] dark:text-[#F8FAFC]">
                      {stageLabel}
                    </span>
                    <span className="tabular-nums text-[#334155] dark:text-[#E2E8F0]">
                      {displayPct}%
                    </span>
                  </div>
                  <div
                    className="h-[7px] w-full rounded-full overflow-hidden bg-slate-900/[0.10] dark:bg-white/[0.09]"
                    style={{
                      boxShadow: isDark
                        ? 'inset 0 1px 3px rgba(0, 0, 0, 0.85)'
                        : 'inset 0 1px 2px rgba(15, 23, 42, 0.14)',
                    }}
                  >
                    <motion.div
                      className="h-full w-full rounded-full will-change-transform"
                      style={{
                        transform: trackTransform,
                        background: isDark
                          ? 'linear-gradient(90deg, #2B59FF 0%, var(--accent) 60%, #7C9BFF 100%)'
                          : 'linear-gradient(90deg, #1D4ED8 0%, #2B59FF 60%, #4D74FF 100%)',
                      }}
                    />
                  </div>
                </motion.div>
              )}

              {stage === 'synced' && (
                <motion.div
                  key="relay-synced"
                  initial={{ y: 22, opacity: 0, filter: 'blur(3px)' }}
                  animate={{ y: 0, opacity: 1, filter: 'blur(0px)' }}
                  exit={{ y: -22, opacity: 0, filter: 'blur(3px)' }}
                  transition={springContent}
                  className="inline-flex items-center justify-center gap-2 whitespace-nowrap leading-none text-[#0F172A] dark:text-[#F8FAFC]"
                >
                  <motion.span
                    initial={{ scale: 0.4, rotate: -25 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={
                      prefersReduced
                        ? { duration: 0.08 }
                        : { type: 'spring', stiffness: 440, damping: 22, delay: 0.04 }
                    }
                    className={`w-[18px] h-[18px] rounded-full flex items-center justify-center shrink-0 ${
                      isDark
                        ? 'bg-[var(--accent)] shadow-[0_2px_8px_rgba(77,116,255,0.45)]'
                        : 'bg-[#0F172A] shadow-[0_2px_8px_rgba(15,23,42,0.22)]'
                    }`}
                  >
                    <Check size={11} strokeWidth={2.8} className="text-white" />
                  </motion.span>
                  <span>Welcome</span>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.button>
        </div>

        <span className="sr-only" aria-live="polite">
          {announcement}
        </span>
      </motion.div>
    </MotionConfig>
  );
}
