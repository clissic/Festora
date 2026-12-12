import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'festora-theme';

type ThemeValue = {
  theme: Theme;
  setTheme: (theme: Theme) => void;
};

const ThemeContext = createContext<ThemeValue | null>(null);

function readTheme(): Theme {
  const current = document.documentElement.getAttribute('data-bs-theme');
  return current === 'dark' ? 'dark' : 'light';
}

function applyTheme(theme: Theme, persist: boolean) {
  document.documentElement.setAttribute('data-bs-theme', theme);
  if (persist) localStorage.setItem(STORAGE_KEY, theme);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(readTheme);

  const value = useMemo<ThemeValue>(() => ({
    theme,
    setTheme(next) {
      setThemeState(next);
      applyTheme(next, true);
    },
  }), [theme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeValue {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme debe usarse dentro de ThemeProvider');
  return value;
}

function switchLabel(theme: Theme): string {
  switch (theme) {
    case 'light':
      return 'Cambiar a modo oscuro';
    case 'dark':
      return 'Cambiar a modo claro';
    default: {
      const exhaustive: never = theme;
      return exhaustive;
    }
  }
}

export function ThemeSwitch() {
  const { theme, setTheme } = useTheme();
  const dark = theme === 'dark';

  return (
    <div className="theme-switch">
      <span className={`material-symbols-outlined${dark ? '' : ' is-on'}`} aria-hidden="true">light_mode</span>
      <div className="form-check form-switch">
        <input
          className="form-check-input"
          type="checkbox"
          role="switch"
          checked={dark}
          aria-label={switchLabel(theme)}
          onChange={(event) => setTheme(event.target.checked ? 'dark' : 'light')}
        />
      </div>
      <span className={`material-symbols-outlined${dark ? ' is-on' : ''}`} aria-hidden="true">dark_mode</span>
    </div>
  );
}
