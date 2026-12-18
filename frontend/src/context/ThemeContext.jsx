import React, { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState('light');

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      document.body.classList.add('bg-[#071739]', 'text-white');
      document.body.classList.remove('bg-[#F4F7FC]', 'text-slate-900');
    } else {
      root.classList.remove('dark');
      document.body.classList.remove('bg-[#071739]', 'text-white');
      document.body.classList.add('bg-[#F4F7FC]', 'text-slate-900');
    }
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  return <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
