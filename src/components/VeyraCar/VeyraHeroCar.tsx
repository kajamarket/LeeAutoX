import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { ArrowLeft, ArrowUpRight, Plus, X } from 'lucide-react';
import AppearanceMenu from './AppearanceMenu';
import HoverVideo, { type HoverPhase } from './HoverVideo';
import { appearanceOptions, baseExterior, type AppearanceMode } from './appearance';
import { SYSTEMS, SYSTEM_IDS, type SystemId } from './systems';
import './veyra.css';

const ROOT_IMAGE = '/media/exterior-polished.png';

interface AppearanceHotspotConfig {
  id: AppearanceMode;
  label: string;
  anchor: { x: number; y: number };
}

const APPEARANCE_HOTSPOTS: AppearanceHotspotConfig[] = [
  { id: 'paint', label: 'Body colour', anchor: { x: 55, y: 51 } },
  { id: 'wheels', label: 'Wheel design', anchor: { x: 48, y: 71 } },
];

type ReelStep =
  | { kind: 'rest'; duration: number }
  | { kind: 'paint'; optionId: string; duration: number }
  | { kind: 'wheels'; optionId: string; duration: number }
  | { kind: 'close-appearance'; duration: number }
  | { kind: 'system-hover'; system: SystemId; duration: number }
  | { kind: 'system-hover-close'; duration: number }
  | { kind: 'system-detail'; system: SystemId; duration: number }
  | { kind: 'system-return'; system: SystemId; duration: number };

const REEL_SEQUENCE: ReelStep[] = [
  { kind: 'rest', duration: 2200 },
  // Tour Paint finishes smoothly
  { kind: 'paint', optionId: 'electric', duration: 2200 },
  { kind: 'paint', optionId: 'lime', duration: 1900 },
  { kind: 'paint', optionId: 'sky', duration: 1900 },
  { kind: 'paint', optionId: 'graphite', duration: 2100 },
  { kind: 'close-appearance', duration: 1400 },
  // Tour Wheel designs smoothly
  { kind: 'wheels', optionId: 'aero', duration: 2500 },
  { kind: 'wheels', optionId: 'forged', duration: 2500 },
  { kind: 'close-appearance', duration: 1400 },
  // Tour Hood (Electric Drive): open -> hold ~2s -> close -> detail cutaway -> return
  { kind: 'system-hover', system: 'drive', duration: 3400 },
  { kind: 'system-hover-close', duration: 1850 },
  { kind: 'system-detail', system: 'drive', duration: 4800 },
  { kind: 'system-return', system: 'drive', duration: 1800 },
  // Tour Battery: open -> hold ~2s -> close -> detail cutaway -> return
  { kind: 'system-hover', system: 'battery', duration: 3400 },
  { kind: 'system-hover-close', duration: 1850 },
  { kind: 'system-detail', system: 'battery', duration: 4800 },
  { kind: 'system-return', system: 'battery', duration: 1800 },
];

const ALL_PRELOAD_IMAGES = Array.from(
  new Set([
    ...appearanceOptions.paint.map((o) => o.image),
    ...appearanceOptions.wheels.map((o) => o.image),
    SYSTEMS.drive.image,
    SYSTEMS.battery.image,
  ])
).filter((src) => src !== baseExterior);

const IDLE_RESUME_MS = 5000;

interface VeyraHeroCarProps {
  onCarLayerHiddenChange?: (hidden: boolean) => void;
}

export default function VeyraHeroCar({ onCarLayerHiddenChange }: VeyraHeroCarProps) {
  const [ready, setReady] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [isInView, setIsInView] = useState(true);
  const [isPageVisible, setIsPageVisible] = useState(
    () => typeof document === 'undefined' || document.visibilityState === 'visible'
  );

  // State machine: overview -> entering -> detail -> returning -> overview
  const [phase, setPhase] = useState<HoverPhase>('overview');
  const [selectedSystem, setSelectedSystem] = useState<SystemId>('drive');
  const [detailVisible, setDetailVisible] = useState(false);
  const [carLayerHidden, setCarLayerHidden] = useState(false);

  // Hover, panel toggle & keyboard preview state for Hood (Drive) / Battery
  const [hoveredSystem, setHoveredSystem] = useState<SystemId | null>(null);
  const [panelHoverSystem, setPanelHoverSystem] = useState<SystemId | null>(null);
  const [videoFallback, setVideoFallback] = useState(false);

  // Paint & Wheels appearance state
  const [appearance, setAppearance] = useState<AppearanceMode | null>(null);
  const [appearancePinned, setAppearancePinned] = useState(false);
  const [appearanceClosing, setAppearanceClosing] = useState(false);
  const [optionId, setOptionId] = useState('silver');
  const [appearanceImage, setAppearanceImage] = useState(baseExterior);
  const [previousImage, setPreviousImage] = useState(baseExterior);
  const [swapTick, setSwapTick] = useState(0);
  const [loadedOptions, setLoadedOptions] = useState<Set<string>>(() => new Set([baseExterior]));
  const [failedOptions, setFailedOptions] = useState<Set<string>>(() => new Set());

  // User interaction & autoplay state
  const [userInteracting, setUserInteracting] = useState(false);
  const [autoplayVisualSystem, setAutoplayVisualSystem] = useState<SystemId | null>(null);
  const [autoplayHighlightHotspot, setAutoplayHighlightHotspot] = useState<
    AppearanceMode | SystemId | null
  >(null);

  const scopeRef = useRef<HTMLDivElement | null>(null);
  const phaseRef = useRef<HoverPhase>(phase);
  const phaseLockRef = useRef(false);
  const transitionTokenRef = useRef(0);
  const selectedSystemRef = useRef<SystemId>(selectedSystem);
  const appearanceRef = useRef<AppearanceMode | null>(appearance);
  const appearancePinnedRef = useRef(appearancePinned);
  const appearanceClosingRef = useRef(appearanceClosing);
  const appearanceImageRef = useRef(appearanceImage);
  const autoplayOwnedAppearanceRef = useRef(false);
  const loadedOptionsRef = useRef<Set<string>>(loadedOptions);
  const failedOptionsRef = useRef<Set<string>>(failedOptions);
  const optionLoadsRef = useRef<Set<string>>(new Set());

  const revealTimerRef = useRef<number | undefined>(undefined);
  const carVisibilityTimerRef = useRef<number | undefined>(undefined);
  const phaseTimerRef = useRef<number | undefined>(undefined);
  const appearanceTimerRef = useRef<number | undefined>(undefined);
  const reelTimerRef = useRef<number | undefined>(undefined);
  const idleTimerRef = useRef<number | undefined>(undefined);

  const reelIndexRef = useRef(0);
  const pointerInsideScopeRef = useRef(false);
  const focusInsideScopeRef = useRef(false);
  const lastTouchActionRef = useRef(0);
  const suppressFocusRef = useRef(false);

  const appearanceButtonsRef = useRef<Partial<Record<AppearanceMode, HTMLButtonElement | null>>>({});
  const systemButtonsRef = useRef<Partial<Record<SystemId, HTMLButtonElement | null>>>({});
  const backButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    selectedSystemRef.current = selectedSystem;
  }, [selectedSystem]);

  useEffect(() => {
    appearanceRef.current = appearance;
  }, [appearance]);

  useEffect(() => {
    appearancePinnedRef.current = appearancePinned;
  }, [appearancePinned]);

  useEffect(() => {
    appearanceClosingRef.current = appearanceClosing;
  }, [appearanceClosing]);

  useEffect(() => {
    appearanceImageRef.current = appearanceImage;
  }, [appearanceImage]);

  useEffect(() => {
    loadedOptionsRef.current = loadedOptions;
  }, [loadedOptions]);

  useEffect(() => {
    failedOptionsRef.current = failedOptions;
  }, [failedOptions]);

  useEffect(() => {
    onCarLayerHiddenChange?.(carLayerHidden);
  }, [carLayerHidden, onCarLayerHiddenChange]);

  const clearAllTimers = useCallback(() => {
    window.clearTimeout(revealTimerRef.current);
    window.clearTimeout(carVisibilityTimerRef.current);
    window.clearTimeout(phaseTimerRef.current);
    window.clearTimeout(appearanceTimerRef.current);
    window.clearTimeout(reelTimerRef.current);
    window.clearTimeout(idleTimerRef.current);
  }, []);

  // Reduced motion preference & unmount cleanup
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener('change', update);
    return () => {
      media.removeEventListener('change', update);
      clearAllTimers();
      transitionTokenRef.current += 1;
    };
  }, [clearAllTimers]);

  // Tab visibility listener
  useEffect(() => {
    const onVisibility = () => {
      setIsPageVisible(document.visibilityState === 'visible');
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // Viewport IntersectionObserver
  useEffect(() => {
    const node = scopeRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]) setIsInView(entries[0].isIntersecting);
      },
      { threshold: 0.15 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Preload initial studio car
  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      const done = () => {
        if (!cancelled) setReady(true);
      };
      if (typeof img.decode === 'function') {
        img.decode().then(done).catch(done);
      } else {
        done();
      }
    };
    img.onerror = (err) => {
      console.error('[VeyraHeroCar] Base exterior image failed to load:', err);
      if (!cancelled) setReady(true);
    };
    img.src = ROOT_IMAGE;
    return () => {
      cancelled = true;
    };
  }, []);

  // Background-preload Paint, Wheels, and Drive/Battery cutaway stills once ready
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    const pending = ALL_PRELOAD_IMAGES.filter((src) => !optionLoadsRef.current.has(src));

    pending.forEach((src) => {
      optionLoadsRef.current.add(src);
      const image = new Image();
      image.onload = () => {
        const markLoaded = () => {
          if (cancelled) return;
          setLoadedOptions((prev) => {
            const next = new Set(prev).add(src);
            loadedOptionsRef.current = next;
            return next;
          });
          setFailedOptions((prev) => {
            const next = new Set(prev);
            next.delete(src);
            failedOptionsRef.current = next;
            return next;
          });
        };
        if (typeof image.decode === 'function') {
          image
            .decode()
            .then(markLoaded)
            .catch((err) => {
              console.error(`[VeyraHeroCar] Failed to decode ${src}:`, err);
              if (!cancelled) {
                setFailedOptions((prev) => {
                  const next = new Set(prev).add(src);
                  failedOptionsRef.current = next;
                  return next;
                });
              }
            });
        } else {
          markLoaded();
        }
      };
      image.onerror = (err) => {
        console.error(`[VeyraHeroCar] Failed to load ${src}:`, err);
        if (!cancelled) {
          setFailedOptions((prev) => {
            const next = new Set(prev).add(src);
            failedOptionsRef.current = next;
            return next;
          });
        }
      };
      image.src = src;
    });

    return () => {
      cancelled = true;
      pending.forEach((src) => optionLoadsRef.current.delete(src));
    };
  }, [ready]);

  const setActiveImageSmooth = useCallback((nextSrc: string) => {
    const currentSrc = appearanceImageRef.current;
    if (currentSrc === nextSrc) return;
    setPreviousImage(currentSrc);
    setAppearanceImage(nextSrc);
    setSwapTick((tick) => tick + 1);
  }, []);

  const closeAppearanceState = useCallback(
    (restoreFocus = false, afterClose?: () => void) => {
      const currentMode = appearanceRef.current;
      if (!currentMode) {
        afterClose?.();
        return;
      }

      window.clearTimeout(appearanceTimerRef.current);
      setAppearanceClosing(true);

      appearanceTimerRef.current = window.setTimeout(
        () => {
          autoplayOwnedAppearanceRef.current = false;
          setAppearance(null);
          setAppearancePinned(false);
          setAppearanceClosing(false);
          setPreviousImage(baseExterior);
          setAppearanceImage(baseExterior);
          setSwapTick(0);

          if (restoreFocus) {
            const isRecentTouch = Date.now() - lastTouchActionRef.current < 1500;
            if (!isRecentTouch) {
              suppressFocusRef.current = true;
              appearanceButtonsRef.current[currentMode]?.focus({ preventScroll: true });
              suppressFocusRef.current = false;
            } else {
              focusInsideScopeRef.current = false;
            }
          }
          afterClose?.();
        },
        reduced ? 0 : 220
      );
    },
    [reduced]
  );

  const scheduleIdleResume = useCallback(() => {
    window.clearTimeout(idleTimerRef.current);
    idleTimerRef.current = window.setTimeout(() => {
      const hasKeyboardFocus = Boolean(scopeRef.current?.querySelector(':focus-visible'));
      // Keep autoplay paused while pointer/focus is inside stage+panel, while in detail, or while user panel is open
      if (
        pointerInsideScopeRef.current ||
        focusInsideScopeRef.current ||
        hasKeyboardFocus ||
        phaseRef.current !== 'overview' ||
        appearancePinnedRef.current ||
        (appearanceRef.current !== null && !autoplayOwnedAppearanceRef.current) ||
        appearanceClosingRef.current
      ) {
        return;
      }
      if (appearanceRef.current && autoplayOwnedAppearanceRef.current) {
        closeAppearanceState(false);
      }
      setHoveredSystem(null);
      setPanelHoverSystem(null);
      setUserInteracting(false);
    }, IDLE_RESUME_MS);
  }, [closeAppearanceState]);

  const engageUserControl = useCallback(
    (scheduleIdleAfter = false) => {
      window.clearTimeout(reelTimerRef.current);
      window.clearTimeout(idleTimerRef.current);
      setAutoplayVisualSystem(null);
      setAutoplayHighlightHotspot(null);
      // Hand off autoplay-owned Paint/Wheels cleanly without keeping autoplay ownership
      if (autoplayOwnedAppearanceRef.current) {
        autoplayOwnedAppearanceRef.current = false;
      }
      setUserInteracting(true);
      if (scheduleIdleAfter) {
        scheduleIdleResume();
      }
    },
    [scheduleIdleResume]
  );

  // Open Paint or Wheels drawer in unified panel
  const openAppearanceState = useCallback(
    (mode: AppearanceMode, options?: { fromAutoplay?: boolean; pin?: boolean }) => {
      const fromAutoplay = options?.fromAutoplay ?? false;
      const pin = options?.pin ?? false;

      if (phaseRef.current !== 'overview' || phaseLockRef.current) return;

      window.clearTimeout(appearanceTimerRef.current);
      setAppearanceClosing(false);
      setHoveredSystem(null);
      setPanelHoverSystem(null);
      setAutoplayVisualSystem(null);
      autoplayOwnedAppearanceRef.current = fromAutoplay;

      if (pin) {
        setAppearancePinned(true);
      }

      if (appearanceRef.current === mode) return;

      const defaultOption = appearanceOptions[mode][0];
      setAppearance(mode);
      setOptionId(defaultOption.id);
      setPreviousImage(baseExterior);
      setAppearanceImage(baseExterior);
      setSwapTick(0);
    },
    []
  );

  const selectAppearanceOption = useCallback(
    (mode: AppearanceMode, id: string, pinByUser: boolean) => {
      const option = appearanceOptions[mode].find((item) => item.id === id);
      if (!option || failedOptionsRef.current.has(option.image)) return;

      if (pinByUser) {
        autoplayOwnedAppearanceRef.current = false;
        setAppearancePinned(true);
        setHoveredSystem(null);
        setPanelHoverSystem(null);
      }
      setOptionId(id);
      setActiveImageSmooth(option.image);
    },
    [setActiveImageSmooth]
  );

  // State machine transition: overview -> entering -> detail -> returning -> overview
  const transitionSystem = useCallback(
    (id: SystemId, returning = false, fromAutoplay = false) => {
      if (phaseLockRef.current || !ready) return;
      if (!returning && phaseRef.current !== 'overview') return;
      if (returning && phaseRef.current !== 'detail') return;

      // Close any open appearance drawer cleanly when entering detail
      if (!returning && appearanceRef.current) {
        window.clearTimeout(appearanceTimerRef.current);
        setAppearance(null);
        setAppearancePinned(false);
        setAppearanceClosing(false);
        setPreviousImage(baseExterior);
        setAppearanceImage(baseExterior);
        setSwapTick(0);
      }

      phaseLockRef.current = true;
      const token = ++transitionTokenRef.current;

      setSelectedSystem(id);
      setHoveredSystem(null);
      setPanelHoverSystem(null);
      setAutoplayVisualSystem(null);
      setPhase(returning ? 'returning' : 'entering');

      window.clearTimeout(revealTimerRef.current);
      window.clearTimeout(carVisibilityTimerRef.current);
      window.clearTimeout(phaseTimerRef.current);

      if (!returning) {
        // 1. Fade out car layer completely (0..340ms) BEFORE cutaway fades in (380ms+)
        setCarLayerHidden(true);
        setDetailVisible(false);

        const revealDelay = reduced ? 0 : 380;
        const settleDelay = reduced ? 0 : 1250;

        revealTimerRef.current = window.setTimeout(() => {
          if (transitionTokenRef.current !== token) return;
          setDetailVisible(true);
        }, revealDelay);

        phaseTimerRef.current = window.setTimeout(() => {
          if (transitionTokenRef.current !== token) return;
          phaseLockRef.current = false;
          setPhase('detail');
          setDetailVisible(true);
          if (!fromAutoplay) {
            window.setTimeout(() => {
              if (transitionTokenRef.current === token) {
                backButtonRef.current?.focus({ preventScroll: true });
              }
            }, 0);
          }
        }, settleDelay);
      } else {
        // 2. Fade out cutaway completely (0..380ms) BEFORE car layer fades back in (420ms+)
        setDetailVisible(false);
        setCarLayerHidden(true);

        const carRestoreDelay = reduced ? 0 : 420;
        const settleDelay = reduced ? 0 : 1250;

        carVisibilityTimerRef.current = window.setTimeout(() => {
          if (transitionTokenRef.current !== token) return;
          setCarLayerHidden(false);
        }, carRestoreDelay);

        phaseTimerRef.current = window.setTimeout(() => {
          if (transitionTokenRef.current !== token) return;
          phaseLockRef.current = false;
          setPhase('overview');
          setDetailVisible(false);
          setCarLayerHidden(false);

          if (!fromAutoplay) {
            window.setTimeout(() => {
              if (transitionTokenRef.current !== token) return;
              const isRecentTouch = Date.now() - lastTouchActionRef.current < 1500;
              if (!isRecentTouch) {
                suppressFocusRef.current = true;
                systemButtonsRef.current[id]?.focus({ preventScroll: true });
                suppressFocusRef.current = false;
              } else {
                focusInsideScopeRef.current = false;
              }
              scheduleIdleResume();
            }, 0);
          }
        }, settleDelay);
      }
    },
    [ready, reduced, scheduleIdleResume]
  );

  const returnToOverview = useCallback(
    (fromUser = true) => {
      if (phaseRef.current !== 'detail') return;
      if (fromUser) {
        engageUserControl(false);
      }
      transitionSystem(selectedSystemRef.current, true, !fromUser);
    },
    [engageUserControl, transitionSystem]
  );

  // Dismiss pinned panel on true outside click/tap (never inside stage+panel region)
  useEffect(() => {
    const onDocumentPointerDown = (event: PointerEvent) => {
      const scope = scopeRef.current;
      if (!scope) return;
      if (scope.contains(event.target as Node | null)) return;

      pointerInsideScopeRef.current = false;
      focusInsideScopeRef.current = false;
      setHoveredSystem(null);
      setPanelHoverSystem(null);

      if (appearanceRef.current) {
        setAppearancePinned(false);
        closeAppearanceState(false, () => {
          if (phaseRef.current === 'overview') scheduleIdleResume();
        });
      } else if (phaseRef.current === 'overview') {
        scheduleIdleResume();
      }
    };

    document.addEventListener('pointerdown', onDocumentPointerDown);
    return () => document.removeEventListener('pointerdown', onDocumentPointerDown);
  }, [closeAppearanceState, scheduleIdleResume]);

  // Escape returns from detail view or closes open panel / hood preview
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (appearanceRef.current) {
        engageUserControl(false);
        setAppearancePinned(false);
        closeAppearanceState(true);
      } else if (panelHoverSystem || hoveredSystem) {
        engageUserControl(false);
        setPanelHoverSystem(null);
        setHoveredSystem(null);
      } else if (phaseRef.current === 'detail') {
        returnToOverview(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [closeAppearanceState, engageUserControl, hoveredSystem, panelHoverSystem, returnToOverview]);

  // Autoplay eligibility: paused while user interacts, panel is open, or pointer/focus is inside
  const canRunAutoplaySession =
    ready &&
    !reduced &&
    isInView &&
    isPageVisible &&
    !userInteracting &&
    !appearancePinned &&
    !(appearance !== null && !autoplayOwnedAppearanceRef.current);

  const isAutoplayActive = canRunAutoplaySession;
  const showControls = !isAutoplayActive;

  // Continuous unhurried tour across Paint, Wheels, Hood open/close, Drive cutaway, Battery open/close, Battery cutaway
  useEffect(() => {
    if (!canRunAutoplaySession) {
      window.clearTimeout(reelTimerRef.current);
      return;
    }

    if (appearanceRef.current && !autoplayOwnedAppearanceRef.current) {
      return;
    }

    if (phaseRef.current === 'detail' && !phaseLockRef.current) {
      transitionSystem(selectedSystemRef.current, true, true);
    }

    let cancelled = false;

    const runStep = () => {
      if (cancelled) return;

      const idx = reelIndexRef.current % REEL_SEQUENCE.length;
      const step = REEL_SEQUENCE[idx];
      reelIndexRef.current = (idx + 1) % REEL_SEQUENCE.length;

      if (step.kind === 'rest') {
        setAutoplayHighlightHotspot(null);
        setAutoplayVisualSystem(null);
        if (appearanceRef.current) {
          closeAppearanceState(false);
        }
        reelTimerRef.current = window.setTimeout(runStep, step.duration);
        return;
      }

      if (step.kind === 'paint' || step.kind === 'wheels') {
        const mode: AppearanceMode = step.kind;
        const option = appearanceOptions[mode].find((o) => o.id === step.optionId);
        if (!option || failedOptionsRef.current.has(option.image)) {
          reelTimerRef.current = window.setTimeout(runStep, 120);
          return;
        }
        if (!loadedOptionsRef.current.has(option.image)) {
          reelIndexRef.current = idx;
          reelTimerRef.current = window.setTimeout(runStep, 250);
          return;
        }
        if (appearanceRef.current !== mode || appearanceClosingRef.current) {
          openAppearanceState(mode, { fromAutoplay: true });
        }
        setAutoplayHighlightHotspot(mode);
        selectAppearanceOption(mode, step.optionId, false);
        reelTimerRef.current = window.setTimeout(runStep, step.duration);
        return;
      }

      if (step.kind === 'close-appearance') {
        setAutoplayHighlightHotspot(null);
        closeAppearanceState(false);
        reelTimerRef.current = window.setTimeout(runStep, step.duration);
        return;
      }

      if (step.kind === 'system-hover') {
        if (appearanceRef.current) {
          closeAppearanceState(false);
        }
        setAutoplayHighlightHotspot(step.system);
        setAutoplayVisualSystem(step.system);
        reelTimerRef.current = window.setTimeout(runStep, step.duration);
        return;
      }

      if (step.kind === 'system-hover-close') {
        setAutoplayHighlightHotspot(null);
        setAutoplayVisualSystem(null);
        reelTimerRef.current = window.setTimeout(runStep, step.duration);
        return;
      }

      if (step.kind === 'system-detail') {
        setAutoplayHighlightHotspot(step.system);
        transitionSystem(step.system, false, true);
        reelTimerRef.current = window.setTimeout(runStep, step.duration);
        return;
      }

      if (step.kind === 'system-return') {
        setAutoplayHighlightHotspot(null);
        transitionSystem(step.system, true, true);
        reelTimerRef.current = window.setTimeout(runStep, step.duration);
      }
    };

    reelTimerRef.current = window.setTimeout(runStep, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(reelTimerRef.current);
    };
  }, [
    canRunAutoplaySession,
    closeAppearanceState,
    openAppearanceState,
    selectAppearanceOption,
    transitionSystem,
  ]);

  const currentSystem = SYSTEMS[selectedSystem];
  const systemControlDisabled = phase !== 'overview';
  const activeSystemPreview = panelHoverSystem || hoveredSystem;

  // Decide which system HoverVideo should display
  const desiredHoverSystem: SystemId | null =
    appearance && !appearanceClosing
      ? null
      : activeSystemPreview || (!userInteracting ? autoplayVisualSystem : null);

  const showAppearanceVisual = Boolean(appearance && !appearanceClosing && !activeSystemPreview);
  const reserveMobileSpace =
    phase === 'overview'
      ? showControls && appearance && !appearanceClosing
        ? 'pb-[212px] lg:pb-[156px]'
        : 'pb-[78px] lg:pb-[64px]'
      : 'pb-0';

  // Unified scope interaction handlers (stage + docked panel as one region)
  function handleScopePointerEnter(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'touch') return;
    pointerInsideScopeRef.current = true;
    engageUserControl(false);
  }

  function handleScopePointerLeave(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'touch') return;
    pointerInsideScopeRef.current = false;
    setHoveredSystem(null);
    setPanelHoverSystem(null);

    if (appearanceRef.current && !appearancePinnedRef.current) {
      closeAppearanceState(false, () => {
        if (phaseRef.current === 'overview' && !focusInsideScopeRef.current) {
          scheduleIdleResume();
        }
      });
      return;
    }

    if (phaseRef.current === 'overview' && !appearancePinnedRef.current && !appearanceRef.current) {
      scheduleIdleResume();
    }
  }

  function handleScopePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'touch') {
      lastTouchActionRef.current = Date.now();
      engageUserControl(true);
    } else {
      engageUserControl(false);
    }
  }

  function handleScopeFocusCapture() {
    focusInsideScopeRef.current = true;
    if (!suppressFocusRef.current) {
      engageUserControl(false);
    }
  }

  function handleScopeBlurCapture(event: React.FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      focusInsideScopeRef.current = false;
      setHoveredSystem(null);
      setPanelHoverSystem(null);

      if (appearanceRef.current && !appearancePinnedRef.current) {
        closeAppearanceState(false, () => {
          if (phaseRef.current === 'overview' && !pointerInsideScopeRef.current) {
            scheduleIdleResume();
          }
        });
        return;
      }

      if (phaseRef.current === 'overview' && !appearancePinnedRef.current && !appearanceRef.current) {
        scheduleIdleResume();
      }
    }
  }

  function handleScopeKeyDownCapture() {
    engageUserControl(false);
  }

  function handleSystemHotspotKeyDown(
    event: ReactKeyboardEvent<HTMLButtonElement>,
    id: SystemId
  ) {
    if (event.key === ' ') {
      event.preventDefault();
      engageUserControl(false);
      if (!systemControlDisabled) {
        if (appearanceRef.current) closeAppearanceState(false);
        setPanelHoverSystem(null);
        setHoveredSystem((prev) => (prev === id ? null : id));
      }
    }
  }

  function handleSystemHotspotClick(
    _event: React.MouseEvent<HTMLButtonElement>,
    id: SystemId
  ) {
    if (systemControlDisabled) return;
    const isTouchTap = Date.now() - lastTouchActionRef.current < 800;

    engageUserControl(isTouchTap);

    if (appearanceRef.current) {
      closeAppearanceState(false);
    }

    // Touch behavior: first tap acts as hover preview, second tap on same hotspot opens detail
    if (isTouchTap && hoveredSystem !== id) {
      setPanelHoverSystem(null);
      setHoveredSystem(id);
      return;
    }

    transitionSystem(id, false, false);
  }

  function handleDockSelectMode(mode: AppearanceMode) {
    engageUserControl(false);
    setHoveredSystem(null);
    setPanelHoverSystem(null);
    if (appearance === mode && appearancePinned) {
      setAppearancePinned(false);
      closeAppearanceState(false);
    } else {
      openAppearanceState(mode, { fromAutoplay: false, pin: true });
    }
  }

  function handleDockToggleSystemPreview(id: SystemId) {
    const isTouchTap = Date.now() - lastTouchActionRef.current < 800;
    engageUserControl(isTouchTap);
    setHoveredSystem(null);
    if (appearanceRef.current) {
      setAppearancePinned(false);
      closeAppearanceState(false);
    }
    setPanelHoverSystem((prev) => (prev === id ? null : id));
  }

  return (
    <div
      ref={scopeRef}
      className={`veyra-scope phase-${phase} ${isAutoplayActive ? 'is-autoplaying' : ''} ${
        carLayerHidden ? 'car-hidden' : ''
      } ${reserveMobileSpace}`}
      role="region"
      aria-label="Interactive concept car visualizer"
      onPointerEnter={handleScopePointerEnter}
      onPointerLeave={handleScopePointerLeave}
      onPointerDown={handleScopePointerDown}
      onFocusCapture={handleScopeFocusCapture}
      onBlurCapture={handleScopeBlurCapture}
      onKeyDownCapture={handleScopeKeyDownCapture}
    >
      <div className="veyra-stage">
        <div className="image-plane">
          {/* Framed Media Envelope */}
          <div className="media-envelope">
            <div className="exterior-envelope">
              <div
                className="car-visual"
                style={
                  {
                    '--focus-x': `${currentSystem.anchor.x}%`,
                    '--focus-y': `${currentSystem.anchor.y}%`,
                  } as CSSProperties
                }
              >
                <img
                  className="car-image"
                  src={ROOT_IMAGE}
                  alt="Silver electric concept coupe in studio lighting"
                  draggable={false}
                />

                {/* Single shared canvas decoding the 4 off-DOM hover videos */}
                <HoverVideo
                  desired={desiredHoverSystem}
                  mode={phase}
                  reduced={reduced}
                  hidePreview={Boolean(appearance && !appearanceClosing)}
                  onFallbackChange={setVideoFallback}
                />

                {/* Still-image crossfade fallback if video decoding fails */}
                {videoFallback && desiredHoverSystem && (
                  <img
                    className="fallback-still shown"
                    src={SYSTEMS[desiredHoverSystem].image}
                    alt=""
                    draggable={false}
                  />
                )}

                {/* Dual-layer smooth Paint & Wheels variant overlay */}
                <div
                  className={`appearance-visual ${showAppearanceVisual ? 'shown' : ''}`}
                  aria-hidden="true"
                >
                  {previousImage !== appearanceImage && (
                    <img
                      className="appearance-layer-base"
                      src={previousImage}
                      alt=""
                      draggable={false}
                    />
                  )}
                  <img
                    key={`${appearanceImage}-${swapTick}`}
                    className={`appearance-layer-active ${swapTick > 0 ? 'crossfade' : ''}`}
                    src={appearanceImage}
                    alt=""
                    draggable={false}
                  />
                </div>
              </div>

              {/* Detail cutaway destination (alone on stage background) */}
              <div className={`detail-visual ${detailVisible ? 'shown' : ''}`}>
                <img
                  className="detail-image"
                  src={currentSystem.image}
                  alt={`Illustrative cutaway of the ${currentSystem.label.toLowerCase()}`}
                  draggable={false}
                />
              </div>
            </div>
          </div>

          {/* Overview Hotspots: Paint, Wheels, Electric Drive, Battery (all visible & 48px) */}
          {phase === 'overview' && ready && (
            <>
              {APPEARANCE_HOTSPOTS.map((item) => {
                const { id, label, anchor } = item;
                const isExpanded = appearance === id && !appearanceClosing;
                const isAutoHighlight = isAutoplayActive && autoplayHighlightHotspot === id;

                return (
                  <button
                    key={id}
                    ref={(node) => {
                      appearanceButtonsRef.current[id] = node;
                    }}
                    type="button"
                    className={`hotspot ${(isExpanded && showControls) || isAutoHighlight ? 'active' : ''}`}
                    style={{ left: `${anchor.x}%`, top: `${anchor.y}%` }}
                    onPointerEnter={(event) => {
                      if (event.pointerType === 'touch') return;
                      engageUserControl(false);
                      if (!appearancePinned) {
                        openAppearanceState(id, { fromAutoplay: false, pin: false });
                      }
                    }}
                    onFocus={() => {
                      if (!suppressFocusRef.current) {
                        engageUserControl(false);
                        if (!appearancePinned) {
                          openAppearanceState(id, { fromAutoplay: false, pin: false });
                        }
                      }
                    }}
                    onClick={() => {
                      const isTouchTap = Date.now() - lastTouchActionRef.current < 800;
                      engageUserControl(isTouchTap);
                      if (appearance === id && appearancePinned) {
                        setAppearancePinned(false);
                        closeAppearanceState(true);
                      } else {
                        openAppearanceState(id, { fromAutoplay: false, pin: true });
                      }
                    }}
                    aria-expanded={isExpanded && showControls}
                    aria-controls={isExpanded ? `appearance-${id}` : 'veyra-control-panel'}
                    aria-label={label}
                  >
                    <span className="hotspot-ring">
                      {isExpanded && appearancePinned && showControls ? (
                        <X size={14} strokeWidth={1.5} />
                      ) : (
                        <Plus size={14} strokeWidth={1.5} />
                      )}
                    </span>
                    <span className="hotspot-label">{id === 'paint' ? 'Paint' : 'Wheels'}</span>
                  </button>
                );
              })}

              {SYSTEM_IDS.map((id) => {
                const sys = SYSTEMS[id];
                const isActive =
                  activeSystemPreview === id ||
                  (isAutoplayActive && autoplayHighlightHotspot === id);

                return (
                  <button
                    key={id}
                    ref={(node) => {
                      systemButtonsRef.current[id] = node;
                    }}
                    type="button"
                    className={`hotspot ${isActive ? 'active' : ''}`}
                    style={{ left: `${sys.anchor.x}%`, top: `${sys.anchor.y}%` }}
                    disabled={systemControlDisabled}
                    aria-label={sys.label}
                    onPointerEnter={(event) => {
                      if (event.pointerType === 'touch') return;
                      engageUserControl(false);
                      if (appearanceRef.current) {
                        setAppearancePinned(false);
                        closeAppearanceState(false);
                      }
                      setPanelHoverSystem(null);
                      setHoveredSystem(id);
                    }}
                    onPointerLeave={(event) => {
                      if (event.pointerType === 'touch') return;
                      setHoveredSystem((prev) => (prev === id ? null : prev));
                    }}
                    onFocus={() => {
                      if (suppressFocusRef.current) return;
                      engageUserControl(false);
                      if (appearanceRef.current) {
                        setAppearancePinned(false);
                        closeAppearanceState(false);
                      }
                      setPanelHoverSystem(null);
                      setHoveredSystem(id);
                    }}
                    onBlur={() => {
                      setHoveredSystem((prev) => (prev === id ? null : prev));
                    }}
                    onKeyDown={(event) => handleSystemHotspotKeyDown(event, id)}
                    onClick={(event) => handleSystemHotspotClick(event, id)}
                  >
                    <span className="hotspot-ring">
                      <Plus size={14} strokeWidth={1.5} />
                    </span>
                    <span className="hotspot-label">
                      <span>{sys.label}</span>
                      <ArrowUpRight size={14} strokeWidth={1.5} />
                    </span>
                  </button>
                );
              })}
            </>
          )}

          {/* Unified Interactive Control Panel (hidden during autoplay & cutaway detail) */}
          {showControls && phase === 'overview' && ready && (
            <AppearanceMenu
              mode={appearance && !appearanceClosing ? appearance : null}
              activeSystemPreview={panelHoverSystem}
              selected={optionId}
              unavailable={failedOptions}
              onSelectMode={handleDockSelectMode}
              onToggleSystemPreview={handleDockToggleSystemPreview}
              onBlurSystemPreview={(id) => {
                setPanelHoverSystem((prev) => (prev === id ? null : prev));
              }}
              onSelectOption={(choiceId) => {
                if (!appearance) return;
                const isTouchTap = Date.now() - lastTouchActionRef.current < 800;
                engageUserControl(isTouchTap);
                selectAppearanceOption(appearance, choiceId, true);
              }}
              onCloseDrawer={() => {
                const isTouchTap = Date.now() - lastTouchActionRef.current < 800;
                engageUserControl(isTouchTap);
                setAppearancePinned(false);
                closeAppearanceState(true, () => {
                  if (!pointerInsideScopeRef.current && !focusInsideScopeRef.current) {
                    scheduleIdleResume();
                  }
                });
              }}
            />
          )}

          {/* Detail View Back Control Only (no text panels, no callout pins) */}
          {showControls && (phase === 'entering' || phase === 'detail' || phase === 'returning') && (
            <button
              ref={backButtonRef}
              type="button"
              className="detail-back"
              disabled={phase !== 'detail'}
              onClick={() => returnToOverview(true)}
              aria-label="Back to vehicle"
            >
              <ArrowLeft size={16} strokeWidth={1.5} />
              <span>{phase === 'returning' ? 'Returning' : 'Back'}</span>
              <kbd>Esc</kbd>
            </button>
          )}
        </div>
      </div>

      {/* Screen-reader status (silent during passive autoplay) */}
      <p className="sr-only" role="status" aria-live={isAutoplayActive ? 'off' : 'polite'}>
        {!isAutoplayActive && phase === 'detail'
          ? `${currentSystem.label} view. Press Escape to return.`
          : !isAutoplayActive && appearance
            ? `${appearance === 'paint' ? 'Body colour' : 'Wheel design'} panel open. Selection: ${optionId}.`
            : 'Interactive vehicle overview. Explore Paint, Wheels, Electric Drive, or Battery.'}
      </p>
    </div>
  );
}
