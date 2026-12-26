import { PRESET_MAP, PRESET_ORDER } from "../data/presets";
import { DeviceConfig, SlotItem } from "../types/device";

export interface M1Payload {
  v: number;
  r: number;
  c: number;
  s: Array<SlotItem | null>;
  sc?: number;
  sr?: number;
  z?: number;
  t?: number;
}

function toBase64Url(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(input: string): Uint8Array {
  let norm = input.replace(/-/g, "+").replace(/_/g, "/");
  while (norm.length % 4) norm += "=";
  const bin = atob(norm);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function matchPresetIndex(item: SlotItem): number {
  for (let i = 0; i < PRESET_ORDER.length; i++) {
    const id = PRESET_ORDER[i];
    const preset = PRESET_MAP[id];
    if (
      preset &&
      item.id === id &&
      item.label === preset.label &&
      item.keyHint === preset.keyHint &&
      (item.keyCode || "") === (preset.keyCode || "")
    ) {
      return i;
    }
  }
  return -1;
}

/**
 * Compact M1 format:
 *   M1:<base64url([rows, cols, sizeCol, sizeStartRow, scale, themeIdx, ...slots])>
 * Each slot is:
 *   - integer index into PRESET_ORDER (0..17) for standard presets
 *   - -1 for empty slot
 *   - [label, keyHint, keyCode] (or [label, keyHint]) for custom slots
 * Decoder remains 100% backward compatible with legacy JSON-object M1 codes.
 */
export function encodeM1(config: DeviceConfig): string {
  const packedSlots: Array<number | string[]> = [];
  for (let i = 0; i < config.rows * config.cols; i++) {
    const item = config.slots[i];
    if (!item || !item.label.trim()) {
      packedSlots.push(-1);
      continue;
    }
    const pIdx = matchPresetIndex(item);
    if (pIdx >= 0) {
      packedSlots.push(pIdx);
    } else if (item.keyCode) {
      packedSlots.push([item.label, item.keyHint, item.keyCode]);
    } else {
      packedSlots.push([item.label, item.keyHint]);
    }
  }
  const arr = [
    config.rows,
    config.cols,
    config.sizeCol,
    config.sizeStartRow,
    config.scale,
    config.themeIdx,
    ...packedSlots,
  ];
  return "M1:" + toBase64Url(new TextEncoder().encode(JSON.stringify(arr)));
}

export function decodeM1(code: string): DeviceConfig | null {
  try {
    const clean = code.trim().replace(/^M1:/i, "").replace(/\s+/g, "");
    if (!clean) return null;
    const parsed: unknown = JSON.parse(
      new TextDecoder().decode(fromBase64Url(clean))
    );

    // New compact array format
    if (Array.isArray(parsed) && parsed.length >= 6) {
      const [rawR, rawC, rawSc, rawSr, rawZ, rawT, ...rawSlots] = parsed;
      if (typeof rawR !== "number" || typeof rawC !== "number") return null;
      const rows = Math.max(1, Math.min(4, Math.round(rawR)));
      const cols = Math.max(2, Math.min(6, Math.round(rawC)));
      const span = Math.min(2, rows);
      const total = rows * cols;
      const slots: Array<SlotItem | null> = Array.from(
        { length: total },
        (_, idx) => {
          const entry = rawSlots[idx];
          if (typeof entry === "number" && entry >= 0) {
            const id = PRESET_ORDER[entry];
            const preset = id ? PRESET_MAP[id] : undefined;
            if (preset) {
              return {
                id,
                label: preset.label,
                keyHint: preset.keyHint,
                keyCode: preset.keyCode || "",
              };
            }
            return null;
          }
          if (
            Array.isArray(entry) &&
            typeof entry[0] === "string" &&
            entry[0].trim()
          ) {
            return {
              id: `slot-${idx}`,
              label: entry[0],
              keyHint: typeof entry[1] === "string" ? entry[1] : "",
              keyCode: typeof entry[2] === "string" ? entry[2] : "",
            };
          }
          return null;
        }
      );
      return {
        rows,
        cols,
        slots,
        sizeCol:
          typeof rawSc === "number"
            ? Math.max(0, Math.min(cols, Math.round(rawSc)))
            : cols,
        sizeStartRow:
          typeof rawSr === "number"
            ? Math.max(0, Math.min(rows - span, Math.round(rawSr)))
            : 0,
        scale:
          typeof rawZ === "number"
            ? Math.max(65, Math.min(160, Math.round(rawZ)))
            : 100,
        themeIdx:
          typeof rawT === "number"
            ? Math.max(0, Math.min(3, Math.round(rawT)))
            : 0,
      };
    }

    // Legacy v1 JSON-object format
    const obj = parsed as Partial<M1Payload>;
    if (
      !obj ||
      typeof obj.r !== "number" ||
      typeof obj.c !== "number" ||
      !Array.isArray(obj.s)
    ) {
      return null;
    }
    const rows = Math.max(1, Math.min(4, Math.round(obj.r)));
    const cols = Math.max(2, Math.min(6, Math.round(obj.c)));
    const total = rows * cols;
    const slots: Array<SlotItem | null> = Array.from({ length: total }, (_, idx) => {
      const item = obj.s?.[idx];
      if (
        item &&
        typeof item === "object" &&
        typeof item.label === "string" &&
        item.label.trim()
      ) {
        return {
          id: typeof item.id === "string" ? item.id : `slot-${idx}`,
          label: item.label,
          keyHint: typeof item.keyHint === "string" ? item.keyHint : "",
          keyCode: typeof item.keyCode === "string" ? item.keyCode : "",
        };
      }
      return null;
    });
    const span = Math.min(2, rows);
    const sizeCol =
      typeof obj.sc === "number"
        ? Math.max(0, Math.min(cols, Math.round(obj.sc)))
        : cols;
    const sizeStartRow =
      typeof obj.sr === "number"
        ? Math.max(0, Math.min(rows - span, Math.round(obj.sr)))
        : 0;
    const scale =
      typeof obj.z === "number"
        ? Math.max(65, Math.min(160, Math.round(obj.z)))
        : 100;
    const themeIdx =
      typeof obj.t === "number"
        ? Math.max(0, Math.min(3, Math.round(obj.t)))
        : 0;
    return { rows, cols, slots, sizeCol, sizeStartRow, scale, themeIdx };
  } catch {
    return null;
  }
}

export interface ResizePreviewResult {
  nextRows: number;
  nextCols: number;
  nextSlots: Array<SlotItem | null>;
  nextSizeCol: number;
  nextSizeStartRow: number;
  relocatedCount: number;
  droppedCount: number;
}

/**
 * Coordinate-preserving row/col resize with auto-relocation into empty slots.
 */
export function computeResizedGrid(
  config: DeviceConfig,
  newRows: number,
  newCols: number
): ResizePreviewResult {
  const nextRows = Math.max(1, Math.min(4, newRows));
  const nextCols = Math.max(2, Math.min(6, newCols));
  const nextSlots: Array<SlotItem | null> = new Array(nextRows * nextCols).fill(null);
  const displaced: SlotItem[] = [];

  for (let r = 0; r < config.rows; r++) {
    for (let c = 0; c < config.cols; c++) {
      const item = config.slots[r * config.cols + c] ?? null;
      if (!item) continue;
      if (r < nextRows && c < nextCols) {
        nextSlots[r * nextCols + c] = item;
      } else {
        displaced.push(item);
      }
    }
  }

  let relocatedCount = 0;
  let droppedCount = 0;
  for (const item of displaced) {
    const emptyIdx = nextSlots.indexOf(null);
    if (emptyIdx !== -1) {
      nextSlots[emptyIdx] = item;
      relocatedCount++;
    } else {
      droppedCount++;
    }
  }

  const span = Math.min(2, nextRows);
  const nextSizeCol = Math.max(0, Math.min(nextCols, config.sizeCol));
  const nextSizeStartRow = Math.max(0, Math.min(nextRows - span, config.sizeStartRow));

  return {
    nextRows,
    nextCols,
    nextSlots,
    nextSizeCol,
    nextSizeStartRow,
    relocatedCount,
    droppedCount,
  };
}
