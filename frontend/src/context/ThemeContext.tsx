import React, { createContext, useContext, useEffect, useState } from 'react';

export type Theme = 'doom-dark' | 'cream';

interface ThemeContextType {
  theme: Theme;
  isDark: boolean;
  isDoomDark: boolean;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: 'doom-dark',
  isDark: true,
  isDoomDark: true,
  toggleTheme: () => {},
  setTheme: () => {},
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<Theme>(() => {
    try {
      const saved = localStorage.getItem('doom_theme');
      return saved === 'cream' ? 'cream' : 'doom-dark';
    } catch {
      return 'doom-dark';
    }
  });

  const isDoomDark = theme === 'doom-dark';

  useEffect(() => {
    const root = document.documentElement;
    if (isDoomDark) {
      root.setAttribute('data-theme', 'doom-dark');
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.removeAttribute('data-theme');
      root.classList.remove('dark');
      root.classList.add('light');
    }
    try {
      localStorage.setItem('doom_theme', theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme, isDoomDark]);

  const setTheme = (next: Theme) => setThemeState(next);
  const toggleTheme = () => setThemeState((prev) => (prev === 'doom-dark' ? 'cream' : 'doom-dark'));

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isDark: isDoomDark,
        isDoomDark,
        toggleTheme,
        setTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => useContext(ThemeContext);
