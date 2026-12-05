import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export type Theme = 'light' | 'dark';

interface ThemeContextType {
  theme: Theme;
  hasUserChosenTheme: boolean;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

function readStoredTheme(): Theme | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const stored = window.localStorage.getItem('theme');
      if (stored === 'light' || stored === 'dark') {
        return stored;
      }
    }
  } catch {
    // Storage access blocked or restricted
  }

  try {
    if (typeof document !== 'undefined' && document.cookie) {
      const match = document.cookie.match(/(?:^|;\s*)theme=(light|dark)(?:;|$)/);
      if (match && (match[1] === 'light' || match[1] === 'dark')) {
        return match[1];
      }
    }
  } catch {
    // Cookie access blocked or restricted
  }

  return null;
}

function readOsPrefersDark(): boolean {
  try {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
  } catch {
    // Ignore media query errors in restricted contexts
  }
  return false;
}

function resolveInitialThemeState(): { theme: Theme; hasUserChosenTheme: boolean } {
  const stored = readStoredTheme();
  if (stored !== null) {
    return { theme: stored, hasUserChosenTheme: true };
  }
  if (readOsPrefersDark()) {
    return { theme: 'dark', hasUserChosenTheme: false };
  }
  return { theme: 'light', hasUserChosenTheme: false };
}

function applyThemeToDocument(nextTheme: Theme) {
  if (typeof document === 'undefined') return;
  try {
    const root = document.documentElement;
    if (nextTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.setAttribute('data-theme', nextTheme);
    root.style.colorScheme = nextTheme;
  } catch {
    // Ignore DOM access issues
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [initial] = useState(resolveInitialThemeState);
  const [theme, setTheme] = useState<Theme>(initial.theme);
  const [hasUserChosenTheme, setHasUserChosenTheme] = useState<boolean>(initial.hasUserChosenTheme);

  useEffect(() => {
    applyThemeToDocument(theme);
    try {
      if (hasUserChosenTheme && typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem('theme', theme);
      }
    } catch {
      // Storage access blocked or restricted
    }
  }, [theme, hasUserChosenTheme]);

  // Listen for OS prefers-color-scheme changes when no manual override exists
  useEffect(() => {
    if (hasUserChosenTheme || typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (event: MediaQueryListEvent) => {
      if (readStoredTheme() !== null) return;
      const next: Theme = event.matches ? 'dark' : 'light';
      applyThemeToDocument(next);
      setTheme(next);
    };

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    }
    mediaQuery.addListener(handleChange);
    return () => mediaQuery.removeListener(handleChange);
  }, [hasUserChosenTheme]);

  const toggleTheme = useCallback(() => {
    setHasUserChosenTheme(true);
    setTheme((prev) => {
      const next: Theme = prev === 'light' ? 'dark' : 'light';
      applyThemeToDocument(next);
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.setItem('theme', next);
        }
      } catch {
        // Storage access blocked or restricted
      }
      return next;
    });
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, hasUserChosenTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}

export function useSectionTheme(): Theme {
  const { theme, hasUserChosenTheme } = useTheme();
  return hasUserChosenTheme ? theme : 'dark';
}
