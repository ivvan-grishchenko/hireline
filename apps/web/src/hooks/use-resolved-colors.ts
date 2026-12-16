import { resolveCssColor } from "@lib/resolve-css-color";
import { useEffect, useState } from "react";

export const useResolvedColors = <K extends string>(
  input: Record<K, string>,
): Record<K, string> | null => {
  const [colors, setColors] = useState<Record<K, string> | null>(null);
  const key = JSON.stringify(input);

  useEffect(() => {
    const source = JSON.parse(key) as Record<K, string>;

    const resolve = () => {
      const next = Object.fromEntries(
        Object.entries<string>(source).map(([k, v]) => [k, resolveCssColor(v)]),
      ) as Record<K, string>;
      setColors((prev) => (prev && JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    };

    resolve();

    const observer = new MutationObserver(resolve);
    observer.observe(document.documentElement, {
      attributeFilter: ["class", "data-theme", "style"],
      attributes: true,
    });
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", resolve);

    return () => {
      observer.disconnect();
      media.removeEventListener("change", resolve);
    };
  }, [key]);

  return colors;
};
