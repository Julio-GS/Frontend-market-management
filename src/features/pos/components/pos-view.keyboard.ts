interface ShortcutTarget {
  tagName?: string;
  isContentEditable?: boolean;
}

interface ShortcutParams {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  target: ShortcutTarget | null;
}

export function shouldHandleGlobalSearchShortcut({
  key,
  ctrlKey,
  metaKey,
  target,
}: ShortcutParams): boolean {
  const isShortcut = (ctrlKey || metaKey) && key.toLowerCase() === "k";
  if (!isShortcut) return false;

  const tagName = target?.tagName?.toUpperCase();
  const isEditable = tagName === "INPUT" || tagName === "TEXTAREA" || target?.isContentEditable;

  return !isEditable;
}

export function getSelectedProductFromKeyboard<T>(results: T[], highlightedIndex: number): T | undefined {
  return results[highlightedIndex] ?? results[0];
}

export function getSearchStateAfterEscape(key: string): {
  shouldCloseSearch: boolean;
  nextHighlightedIndex: number;
} {
  const shouldCloseSearch = key === "Escape";
  return {
    shouldCloseSearch,
    nextHighlightedIndex: -1,
  };
}
