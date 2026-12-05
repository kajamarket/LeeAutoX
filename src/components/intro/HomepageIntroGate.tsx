import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import RelayButtonPreloader from './RelayButtonPreloader';
import { claimIntroSession, finishIntroSession, isAdminPath, isHomeEntryPath } from './sessionGate';
import { readCachedPreloaderEnabled, useSiteSettings } from '../../context/SiteSettingsContext';

type IntroStage = 'admin_bypass' | 'active' | 'done';

function resolveInitialStage(pathname: string, cachedEnabled: boolean | null): IntroStage {
  if (isAdminPath(pathname)) {
    return 'admin_bypass';
  }
  if (!isHomeEntryPath(pathname)) {
    finishIntroSession();
    return 'done';
  }
  if (cachedEnabled === false) {
    return 'done';
  }
  return claimIntroSession(pathname) ? 'active' : 'done';
}

interface HomepageIntroGateProps {
  children: React.ReactNode;
}

export default function HomepageIntroGate({ children }: HomepageIntroGateProps) {
  const { pathname } = useLocation();
  const { preloaderEnabled, settingsLoaded } = useSiteSettings();
  const [stage, setStage] = useState<IntroStage>(() =>
    resolveInitialStage(pathname, preloaderEnabled ?? readCachedPreloaderEnabled())
  );

  // Dismiss cleanly if user navigates off '/' or authoritative settings disable preloader
  useEffect(() => {
    if (isAdminPath(pathname)) {
      setStage('admin_bypass');
      return;
    }

    if (!isHomeEntryPath(pathname)) {
      finishIntroSession();
      setStage('done');
      return;
    }

    if (settingsLoaded && preloaderEnabled === false && stage === 'active') {
      finishIntroSession();
      setStage('done');
    }
  }, [pathname, settingsLoaded, preloaderEnabled, stage]);

  const isBlocking = stage === 'active' && preloaderEnabled !== false;

  // Lock body scroll only while the intro overlay is visibly active; restore cleanly afterwards
  useEffect(() => {
    if (!isBlocking || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isBlocking]);

  const handleComplete = () => {
    finishIntroSession();
    setStage('done');
  };

  return (
    <>
      {isBlocking && <RelayButtonPreloader onComplete={handleComplete} />}
      <div
        aria-hidden={isBlocking ? true : undefined}
        inert={isBlocking ? true : undefined}
        className={
          isBlocking
            ? 'fixed inset-0 overflow-hidden opacity-0 invisible pointer-events-none select-none'
            : 'opacity-100 visible transition-opacity duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]'
        }
      >
        {children}
      </div>
    </>
  );
}
