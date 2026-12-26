export interface ParsedShortcut {
  key: string;
  code: string;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  metaKey: boolean;
}

const SPECIAL_KEY_MAP: Record<string, { key: string; code: string }> = {
  space: { key: " ", code: "Space" },
  del: { key: "Delete", code: "Delete" },
  delete: { key: "Delete", code: "Delete" },
  backspace: { key: "Backspace", code: "Backspace" },
  enter: { key: "Enter", code: "Enter" },
  esc: { key: "Escape", code: "Escape" },
  escape: { key: "Escape", code: "Escape" },
  tab: { key: "Tab", code: "Tab" },
  "+": { key: "+", code: "Equal" },
  "=": { key: "=", code: "Equal" },
  "-": { key: "-", code: "Minus" },
  "[": { key: "[", code: "BracketLeft" },
  "]": { key: "]", code: "BracketRight" },
  arrowup: { key: "ArrowUp", code: "ArrowUp" },
  arrowdown: { key: "ArrowDown", code: "ArrowDown" },
  arrowleft: { key: "ArrowLeft", code: "ArrowLeft" },
  arrowright: { key: "ArrowRight", code: "ArrowRight" },
};

export function parseShortcut(keyHint: string, fallbackCode?: string): ParsedShortcut {
  const parts = keyHint
    .split("+")
    .map((p) => p.trim())
    .filter(Boolean);

  let ctrlKey = false;
  let shiftKey = false;
  let altKey = false;
  let metaKey = false;
  let mainToken = "";

  for (const part of parts) {
    const low = part.toLowerCase();
    if (low === "ctrl" || low === "control") ctrlKey = true;
    else if (low === "shift") shiftKey = true;
    else if (low === "alt" || low === "option") altKey = true;
    else if (low === "cmd" || low === "meta" || low === "command") metaKey = true;
    else mainToken = part;
  }

  // Handle standalone "+" key like "+"
  if (!mainToken && keyHint.trim() === "+") {
    mainToken = "+";
  }

  const lowMain = mainToken.toLowerCase();
  if (SPECIAL_KEY_MAP[lowMain]) {
    return {
      ...SPECIAL_KEY_MAP[lowMain],
      ctrlKey,
      shiftKey,
      altKey,
      metaKey,
    };
  }

  let key = mainToken;
  let code = fallbackCode || "";
  if (mainToken.length === 1) {
    if (/[a-zA-Z]/.test(mainToken)) {
      key = shiftKey ? mainToken.toUpperCase() : mainToken.toLowerCase();
      code = code || `Key${mainToken.toUpperCase()}`;
    } else if (/[0-9]/.test(mainToken)) {
      key = mainToken;
      code = code || `Digit${mainToken}`;
    }
  }

  return { key, code, ctrlKey, shiftKey, altKey, metaKey };
}

const KEY_CODE_MAP: Record<string, number> = {
  Space: 32,
  Delete: 46,
  Backspace: 8,
  Enter: 13,
  Escape: 27,
  Tab: 9,
  BracketLeft: 219,
  BracketRight: 221,
  Minus: 189,
  Equal: 187,
  ArrowLeft: 37,
  ArrowUp: 38,
  ArrowRight: 39,
  ArrowDown: 40,
};

function resolveNumericKeyCode(code: string, key: string): number {
  if (KEY_CODE_MAP[code]) return KEY_CODE_MAP[code];
  if (/^Key[A-Z]$/.test(code)) return code.charCodeAt(3);
  if (/^Digit[0-9]$/.test(code)) return code.charCodeAt(5);
  const fMatch = /^F([1-9]|1[0-2])$/.exec(code);
  if (fMatch) return 111 + Number(fMatch[1]);
  if (key.length === 1) return key.toUpperCase().charCodeAt(0);
  return 0;
}

function findLargestVisibleCanvas(): HTMLElement | null {
  const canvases = Array.from(document.querySelectorAll("canvas"));
  let best: HTMLElement | null = null;
  let bestArea = 0;
  for (const cv of canvases) {
    const r = cv.getBoundingClientRect();
    const area = r.width * r.height;
    if (area > bestArea) {
      bestArea = area;
      best = cv;
    }
  }
  return best;
}

export function dispatchShortcutKey(keyHint: string, fallbackCode?: string): void {
  if (!keyHint.trim()) return;
  const parsed = parseShortcut(keyHint, fallbackCode);
  const kc = resolveNumericKeyCode(parsed.code, parsed.key);
  const isMac = /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent);
  const init: KeyboardEventInit = {
    key: parsed.key,
    code: parsed.code,
    keyCode: kc,
    which: kc,
    ctrlKey: parsed.ctrlKey,
    shiftKey: parsed.shiftKey,
    altKey: parsed.altKey,
    metaKey: parsed.metaKey || (isMac && parsed.ctrlKey),
    bubbles: true,
    cancelable: true,
    composed: true,
    view: window,
  };
  const target = findLargestVisibleCanvas() || document.activeElement || document.body;
  try {
    const mkEv = (type: string) => {
      const ev = new KeyboardEvent(type, init);
      if (kc) {
        try {
          Object.defineProperty(ev, "keyCode", { get: () => kc });
          Object.defineProperty(ev, "which", { get: () => kc });
        } catch {
          // ignore if non-configurable
        }
      }
      return ev;
    };
    target.dispatchEvent(mkEv("keydown"));
    target.dispatchEvent(mkEv("keyup"));
  } catch {
    // Ignore synthetic dispatch failures in locked environments
  }
}

export function formatCapturedKeyEvent(e: KeyboardEvent): {
  keyHint: string;
  keyCode: string;
} | null {
  if (["Control", "Shift", "Alt", "Meta"].includes(e.key)) {
    return null;
  }
  const mods: string[] = [];
  if (e.ctrlKey) mods.push("Ctrl");
  if (e.shiftKey) mods.push("Shift");
  if (e.altKey) mods.push("Alt");
  if (e.metaKey) mods.push("Cmd");

  let keyLabel = e.key;
  if (e.key === " ") keyLabel = "Space";
  else if (e.key === "Delete") keyLabel = "Del";
  else if (e.key === "Escape") keyLabel = "Esc";
  else if (e.key.length === 1) keyLabel = e.key.toUpperCase();

  mods.push(keyLabel);
  return {
    keyHint: mods.join("+"),
    keyCode: e.code || "",
  };
}
