import { describe, expect, it } from "vitest";

import {
  getSearchStateAfterEscape,
  getSelectedProductFromKeyboard,
  shouldHandleGlobalSearchShortcut,
} from "./pos-view.keyboard";

describe("pos-view keyboard helpers", () => {
  it("habilita Ctrl/Cmd+K solo fuera de campos editables", () => {
    expect(
      shouldHandleGlobalSearchShortcut({
        key: "k",
        ctrlKey: true,
        metaKey: false,
        target: { tagName: "DIV", isContentEditable: false },
      })
    ).toBe(true);

    expect(
      shouldHandleGlobalSearchShortcut({
        key: "k",
        ctrlKey: false,
        metaKey: true,
        target: { tagName: "INPUT", isContentEditable: false },
      })
    ).toBe(false);
  });

  it("selecciona highlighted y cae al primero cuando Enter no tiene highlight", () => {
    const results = [{ id: "a" }, { id: "b" }, { id: "c" }];

    expect(getSelectedProductFromKeyboard(results, 1)).toEqual({ id: "b" });
    expect(getSelectedProductFromKeyboard(results, -1)).toEqual({ id: "a" });
    expect(getSelectedProductFromKeyboard([], -1)).toBeUndefined();
  });

  it("Escape cierra estado contextual sin importar highlight previo", () => {
    expect(getSearchStateAfterEscape("Escape")).toEqual({
      shouldCloseSearch: true,
      nextHighlightedIndex: -1,
    });

    expect(getSearchStateAfterEscape("Enter")).toEqual({
      shouldCloseSearch: false,
      nextHighlightedIndex: -1,
    });
  });
});
