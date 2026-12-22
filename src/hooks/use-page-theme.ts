import { useEffect } from 'react';

import { useSetting } from '#hooks/use-setting';
import { themeSetting } from '#lib/settings';

/** Applies the theme to a page of the extension. The overlay sets it on its own element. */
export function usePageTheme() {
  const [theme, setTheme] = useSetting(themeSetting);

  useEffect(() => {
    if (theme) document.documentElement.dataset.theme = theme;
  }, [theme]);

  return [theme, setTheme] as const;
}
