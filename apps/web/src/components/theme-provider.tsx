import type { ReactNode } from 'react';

import { ScriptOnce } from '@tanstack/react-router';
import { createContext, useCallback, useEffect, useMemo, useState } from 'react';

type Theme = 'dark' | 'light' | 'system';

type ThemeProviderProps = {
  children: ReactNode;
  defaultTheme?: Theme;
  storageKey?: string;
};

type ThemeProviderState = {
  theme: Theme;
  setTheme: (theme: Theme) => void;
};

// JSON.stringify does not escape `<`, so a value containing `</script>`
// could break out of the inline script element. Escape the characters
// that could terminate the script (or a JS string literal) before
// interpolating the JSON-encoded value into the generated script.
const inlineScriptCharMap: Record<string, string> = {
  '\0': '\\0',
  '\b': '\\b',
  '\t': '\\t',
  '\n': '\\n',
  '\f': '\\f',
  '\r': '\\r',
  '<': '\\u003C',
  '>': '\\u003E',
  '\u2028': '\\u2028',
  '\u2029': '\\u2029',
};

const escapeForInlineScript = (value: string) =>
  JSON.stringify(value).replace(
    /[<>\b\f\n\r\t\0\u2028\u2029]/g,
    (char) => inlineScriptCharMap[char],
  );

const getThemeScript = (storageKey: string, defaultTheme: Theme) => {
  const key = escapeForInlineScript(storageKey);
  const fallback = escapeForInlineScript(defaultTheme);

  return `(function(){try{var t=localStorage.getItem(${key});if(t!=='light'&&t!=='dark'&&t!=='system'){t=${fallback}}var d=matchMedia('(prefers-color-scheme: dark)').matches;var r=t==='system'?(d?'dark':'light'):t;var e=document.documentElement;e.classList.add(r);e.style.colorScheme=r}catch(e){}})();`;
};

const ThemeProviderContext = createContext<ThemeProviderState>({
  setTheme: () => {},
  theme: 'system',
});

const applyTheme = (theme: Theme) => {
  const root = document.documentElement;
  root.classList.remove('light', 'dark');

  const resolved =
    theme === 'system'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light'
      : theme;

  root.classList.add(resolved);
  root.style.colorScheme = resolved;
};

const ThemeProvider = ({
  children,
  defaultTheme = 'system',
  storageKey = 'theme',
}: ThemeProviderProps) => {
  const [theme, setThemeState] = useState<Theme>(defaultTheme);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(storageKey);
    // oxlint-disable-next-line react/set-state-in-effect
    setThemeState(
      stored === 'light' || stored === 'dark' || stored === 'system' ? stored : defaultTheme,
    );
    setMounted(true);
  }, [defaultTheme, storageKey]);

  useEffect(() => {
    if (!mounted) return;
    applyTheme(theme);
  }, [theme, mounted]);

  useEffect(() => {
    if (!mounted || theme !== 'system') return;

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyTheme('system');
    media.addEventListener('change', onChange);

    return () => media.removeEventListener('change', onChange);
  }, [theme, mounted]);

  const setTheme = useCallback(
    (next: Theme) => {
      localStorage.setItem(storageKey, next);
      setThemeState(next);
    },
    [storageKey],
  );

  const contextValue = useMemo(() => ({ setTheme, theme }), [theme, setTheme]);

  return (
    <ThemeProviderContext value={contextValue}>
      <ScriptOnce>{getThemeScript(storageKey, defaultTheme)}</ScriptOnce>
      {children}
    </ThemeProviderContext>
  );
};

export { ThemeProvider, ThemeProviderContext };
