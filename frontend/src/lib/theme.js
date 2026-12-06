// Pure helpers so the theme logic can be tested without a browser.
export const THEME_KEY = 'theme';

export function readSavedTheme(storage) {
  try {
    const value = storage?.getItem(THEME_KEY);
    return value === 'dark' || value === 'light' ? value : null;
  } catch {
    return null;
  }
}

export function resolveInitialTheme(storage, prefersDark = false) {
  return readSavedTheme(storage) || (prefersDark ? 'dark' : 'light');
}

export function applyTheme(root, theme) {
  root?.classList.toggle('dark', theme === 'dark');
}

export function saveTheme(storage, theme) {
  try {
    storage?.setItem(THEME_KEY, theme);
  } catch {
    /* private mode: the theme just is not remembered */
  }
}
