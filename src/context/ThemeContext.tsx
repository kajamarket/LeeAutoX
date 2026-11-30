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
  return null;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => readStoredTheme() ?? 'light');
  const [hasUserChosenTheme, setHasUserChosenTheme] = useState<boolean>(
    () => readStoredTheme() !== null
  );

  useEffect(() => {
    try {
      if (theme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      if (hasUserChosenTheme && typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem('theme', theme);
      }
    } catch {
      // Storage access blocked or restricted
    }
  }, [theme, hasUserChosenTheme]);

  const toggleTheme = useCallback(() => {
    setHasUserChosenTheme(true);
    setTheme((prev) => {
      const next: Theme = prev === 'light' ? 'dark' : 'light';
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
