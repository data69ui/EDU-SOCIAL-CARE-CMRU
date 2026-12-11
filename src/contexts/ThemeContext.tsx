import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { Moon, Sun } from 'lucide-react';

export type ThemeMode = 'light' | 'dark';

const THEME_STORAGE_KEY = 'edu_cmru_theme';

interface ThemeContextValue {
  theme: ThemeMode;
  isDark: boolean;
  setTheme: (next: ThemeMode) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const stored = window.sessionStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'dark' || stored === 'light') return stored;
  } catch {
    // Ignore storage access errors
  }
  return 'light';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(readInitialTheme);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }
    try {
      window.sessionStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage access errors
    }
  }, [theme]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      isDark: theme === 'dark',
      setTheme: setThemeState,
      toggleTheme: () => setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark')),
    }),
    [theme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    return {
      theme: 'light',
      isDark: false,
      setTheme: () => {},
      toggleTheme: () => {},
    };
  }
  return ctx;
}

interface ThemeToggleButtonProps {
  variant?: 'icon' | 'pill' | 'sidebar';
  className?: string;
}

export function ThemeToggleButton({
  variant = 'pill',
  className = '',
}: ThemeToggleButtonProps) {
  const { theme, isDark, setTheme, toggleTheme } = useTheme();

  if (variant === 'sidebar') {
    return (
      <div
        role="group"
        aria-label="เลือกโหมดการแสดงผล"
        className={`grid grid-cols-2 gap-1 rounded-xl border border-white/15 bg-slate-950/35 p-1 ${className}`}
      >
        <button
          type="button"
          onClick={() => setTheme('light')}
          aria-pressed={theme === 'light'}
          className={`flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
            theme === 'light'
              ? 'bg-white text-[#1E3A8A] font-semibold shadow-xs'
              : 'text-sky-100/80 hover:text-white hover:bg-white/10'
          }`}
        >
          <Sun className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>โหมดสว่าง</span>
        </button>
        <button
          type="button"
          onClick={() => setTheme('dark')}
          aria-pressed={theme === 'dark'}
          className={`flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
            theme === 'dark'
              ? 'bg-[#2563EB] text-white border border-sky-300/40 font-semibold shadow-xs'
              : 'text-sky-100/80 hover:text-white hover:bg-white/10'
          }`}
        >
          <Moon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>โหมดมืด</span>
        </button>
      </div>
    );
  }

  if (variant === 'icon') {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? 'สลับเป็นโหมดสว่าง (Light Mode)' : 'สลับเป็นโหมดมืด (Dark Mode)'}
        title={isDark ? 'สลับเป็นโหมดสว่าง' : 'สลับเป็นโหมดมืด'}
        className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#DCE6F2] bg-[#F4F8FC] text-[#1E3A8A] hover:bg-[#E8F1FC] dark:border-[#334155] dark:bg-[#1E293B] dark:text-[#7DD3FC] dark:hover:bg-[#273549] transition-colors ${className}`}
      >
        {isDark ? (
          <Sun className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Moon className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'สลับเป็นโหมดสว่าง (Light Mode)' : 'สลับเป็นโหมดมืด (Dark Mode)'}
      className={`inline-flex items-center gap-1.5 rounded-xl border border-[#DCE6F2] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-[#F4F8FC] dark:border-[#334155] dark:bg-[#1E293B] dark:text-[#F1F5F9] dark:hover:bg-[#273549] transition-colors whitespace-nowrap shrink-0 ${className}`}
    >
      {isDark ? (
        <>
          <Sun className="h-3.5 w-3.5 text-[#7DD3FC] shrink-0" aria-hidden="true" />
          <span>โหมดสว่าง</span>
        </>
      ) : (
        <>
          <Moon className="h-3.5 w-3.5 text-[#1E3A8A] shrink-0" aria-hidden="true" />
          <span>โหมดมืด</span>
        </>
      )}
    </button>
  );
}
