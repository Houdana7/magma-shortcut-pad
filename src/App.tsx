import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  AlertTriangle,
  ClipboardCopy,
  Download,
  ExternalLink,
  LayoutGrid,
  Palette,
  Play,
  Search,
  ShoppingBag,
} from "lucide-react";
import { DeviceGuideTabs } from "./components/DeviceGuideTabs";
import { ExportHtmlModal } from "./components/ExportHtmlModal";
import { FloatingDevice } from "./components/FloatingDevice";
import { HelpModal } from "./components/HelpModal";
import { SplitViewMode } from "./components/SplitViewMode";
import { TestCanvasHandle, TestCanvasPanel } from "./components/TestCanvasPanel";
import { BG_SWATCHES, DEFAULT_DEVICE_CONFIG } from "./data/presets";
import { DeviceConfig, SlotItem } from "./types/device";
import {
  buildBookmarkletCode,
  buildCompactBookmarkletCode,
  buildLoaderBookmarkletCode,
  DEFAULT_CLOUDFLARE_URL,
  normalizeBaseUrl,
} from "./utils/bookmarklet";

const BG_STORAGE_KEY = "magma-lh-page-bg-color";
const CONFIG_STORAGE_KEY = "magma-lh-device-config-v9";
const CF_URL_STORAGE_KEY = "magma-lh-cloudflare-url";

type SpellVariant = "short" | "full" | "loader";

function loadInitialCfUrl(): string {
  try {
    const saved = localStorage.getItem(CF_URL_STORAGE_KEY);
    if (saved && saved.trim()) return saved.trim();
  } catch {
    // ignore
  }
  return DEFAULT_CLOUDFLARE_URL;
}

function isInitialSplitMode(): boolean {
  try {
    return new URLSearchParams(window.location.search).get("mode") === "split";
  } catch {
    return false;
  }
}

function isInitialHelpMode(): boolean {
  try {
    return new URLSearchParams(window.location.search).get("mode") === "help";
  } catch {
    return false;
  }
}

function loadInitialBg(): string {
  try {
    const saved = localStorage.getItem(BG_STORAGE_KEY);
    if (saved && /^#[0-9a-fA-F]{6}$/.test(saved)) {
      return saved.toLowerCase();
    }
  } catch {
    // ignore
  }
  return "#ffffff";
}

function loadInitialConfig(): DeviceConfig {
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<DeviceConfig>;
      if (
        typeof p.rows === "number" &&
        typeof p.cols === "number" &&
        Array.isArray(p.slots)
      ) {
        const rows = Math.max(1, Math.min(4, Math.round(p.rows)));
        const cols = Math.max(2, Math.min(6, Math.round(p.cols)));
        const span = Math.min(2, rows);
        return {
          rows,
          cols,
          slots: Array.from({ length: rows * cols }, (_, i) => p.slots?.[i] ?? null),
          sizeCol:
            typeof p.sizeCol === "number"
              ? Math.max(0, Math.min(cols, p.sizeCol))
              : cols,
          sizeStartRow:
            typeof p.sizeStartRow === "number"
              ? Math.max(0, Math.min(rows - span, p.sizeStartRow))
              : 0,
          scale:
            typeof p.scale === "number"
              ? Math.max(65, Math.min(160, p.scale))
              : 100,
          themeIdx:
            typeof p.themeIdx === "number"
              ? Math.max(0, Math.min(3, p.themeIdx))
              : 0,
        };
      }
    }
  } catch {
    // ignore
  }
  return {
    ...DEFAULT_DEVICE_CONFIG,
    slots: DEFAULT_DEVICE_CONFIG.slots.map((s) => (s ? { ...s } : null)),
  };
}

function isDarkHex(hex: string): boolean {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return false;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 < 128;
}

export default function App() {
  const [bgColor, setBgColor] = useState<string>(() => loadInitialBg());
  const [config, setConfig] = useState<DeviceConfig>(() => loadInitialConfig());
  const [deviceOpen, setDeviceOpen] = useState(false);
  const [openHelpOnLaunch, setOpenHelpOnLaunch] = useState(false);
  const [showSpellBox, setShowSpellBox] = useState(false);
  const [spellVariant, setSpellVariant] = useState<SpellVariant>("short");
  const [cloudflareUrl, setCloudflareUrl] = useState<string>(() =>
    loadInitialCfUrl()
  );
  const [splitMode, setSplitMode] = useState<boolean>(() =>
    isInitialSplitMode()
  );
  const [helpMode, setHelpMode] = useState<boolean>(() => isInitialHelpMode());
  const [standaloneHelpPage, setStandaloneHelpPage] = useState<number>(0);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showTestCanvas, setShowTestCanvas] = useState(false);
  const [brushSize, setBrushSize] = useState<number | null>(null);
  const [landingToast, setLandingToast] = useState<string | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const canvasRef = useRef<TestCanvasHandle | null>(null);
  const bookmarkletAnchorRef = useRef<HTMLAnchorElement | null>(null);

  const showToast = useCallback((msg: string) => {
    setLandingToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setLandingToast(null), 2400);
  }, []);

  // Sync background color to document & localStorage
  useEffect(() => {
    const safe = /^#[0-9a-fA-F]{6}$/.test(bgColor)
      ? bgColor.toLowerCase()
      : "#ffffff";
    document.documentElement.style.backgroundColor = safe;
    document.body.style.backgroundColor = safe;
    document.body.style.color = isDarkHex(safe) ? "#f8fafc" : "#1f2937";
    try {
      localStorage.setItem(BG_STORAGE_KEY, safe);
    } catch {
      // ignore
    }
  }, [bgColor]);

  // Persist device config to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
    } catch {
      // ignore
    }
  }, [config]);

  // Persist Cloudflare host URL
  useEffect(() => {
    try {
      localStorage.setItem(CF_URL_STORAGE_KEY, cloudflareUrl);
    } catch {
      // ignore
    }
  }, [cloudflareUrl]);

  const helpHtmlUrl = useMemo(
    () => `${normalizeBaseUrl(cloudflareUrl)}/help.html`,
    [cloudflareUrl]
  );
  const spellFull = useMemo(
    () => buildBookmarkletCode(config, helpHtmlUrl),
    [config, helpHtmlUrl]
  );
  const spellShort = useMemo(
    () => buildCompactBookmarkletCode(config),
    [config]
  );
  const spellLoader = useMemo(
    () => buildLoaderBookmarkletCode(cloudflareUrl),
    [cloudflareUrl]
  );

  const activeSpellCode =
    spellVariant === "short"
      ? spellShort
      : spellVariant === "loader"
        ? spellLoader
        : spellFull;

  // React 19 replaces JSX href="javascript:..." with a throwing error stub.
  // Apply the real bookmarklet URL via native setAttribute so drag-to-bookmark works.
  useLayoutEffect(() => {
    const el = bookmarkletAnchorRef.current;
    if (!el) return;
    el.setAttribute("href", activeSpellCode);
  }, [activeSpellCode, splitMode, helpMode]);

  const handleCopySpell = async () => {
    const label =
      spellVariant === "short"
        ? "短縮版呪文"
        : spellVariant === "loader"
          ? "1行ローダー呪文"
          : "標準版呪文";
    try {
      await navigator.clipboard.writeText(activeSpellCode);
      showToast(`${label}（${activeSpellCode.length.toLocaleString()}文字）をコピーしました`);
    } catch {
      setShowSpellBox(true);
      showToast("下の枠から呪文をコピーしてください");
    }
  };

  const handleLaunch = (withHelp: boolean) => {
    setOpenHelpOnLaunch(withHelp);
    setDeviceOpen(true);
    if (!withHelp) {
      setShowTestCanvas(true);
    }
  };

  const handleTriggerSlot = useCallback(
    (slot: SlotItem) => {
      // Map slot to interactive test canvas action if open (or by id / keyHint)
      const hint = slot.keyHint.trim().toLowerCase();
      let cmd = slot.id;
      if (hint === "ctrl+z") cmd = "undo";
      else if (hint === "ctrl+y" || hint === "ctrl+shift+z") cmd = "redo";
      else if (hint === "b") cmd = "pen";
      else if (hint === "e") cmd = "eraser";
      else if (hint === "i") cmd = "eyedrop";
      else if (hint === "h") cmd = "flip";
      else if (hint === "l") cmd = "lasso";
      else if (hint === "g") cmd = "fill";
      else if (hint === "space") cmd = "hand";
      else if (hint === "+") cmd = "zoomIn";
      else if (hint === "-") cmd = "zoomOut";
      else if (hint === "del" || hint === "delete") cmd = "clear";
      else if (hint === "1") cmd = "preset1";
      else if (hint === "2") cmd = "preset2";
      else if (hint === "3") cmd = "preset3";

      canvasRef.current?.executeCommand(cmd);
    },
    []
  );

  const handleChangeBrushSize = useCallback((delta: number) => {
    setBrushSize((cur) => {
      const base = cur === null ? 16 : cur;
      return Math.max(1, Math.min(200, base + delta));
    });
  }, []);

  const handleSetBrushSize = useCallback((nextSize: number) => {
    setBrushSize(Math.max(1, Math.min(200, Math.round(nextSize))));
  }, []);

  // Wire real keyboard shortcuts to the test canvas when visible
  useEffect(() => {
    if (!showTestCanvas) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT")
      ) {
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        canvasRef.current?.executeCommand(e.shiftKey ? "redo" : "undo");
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        canvasRef.current?.executeCommand("redo");
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        const k = e.key.toLowerCase();
        if (k === "b") canvasRef.current?.executeCommand("pen");
        else if (k === "e") canvasRef.current?.executeCommand("eraser");
        else if (k === "i") canvasRef.current?.executeCommand("eyedrop");
        else if (k === "h") canvasRef.current?.executeCommand("flip");
        else if (k === "g") canvasRef.current?.executeCommand("fill");
        else if (k === "[") handleChangeBrushSize(-2);
        else if (k === "]") handleChangeBrushSize(2);
        else if (k === "1") canvasRef.current?.executeCommand("preset1");
        else if (k === "2") canvasRef.current?.executeCommand("preset2");
        else if (k === "3") canvasRef.current?.executeCommand("preset3");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showTestCanvas, handleChangeBrushSize]);

  if (helpMode) {
    return (
      <div className="min-h-screen bg-slate-900 px-4 py-6 flex flex-col items-center gap-3">
        <HelpModal
          pageIndex={standaloneHelpPage}
          onSelectPage={setStandaloneHelpPage}
          onClose={() => setHelpMode(false)}
        />
      </div>
    );
  }

  if (splitMode) {
    return (
      <>
        <SplitViewMode
          config={config}
          onChangeTheme={(themeIdx) =>
            setConfig((prev) => ({ ...prev, themeIdx }))
          }
          onOpenHelp={() => {
            setOpenHelpOnLaunch(true);
            setDeviceOpen(true);
          }}
          onExit={() => {
            setSplitMode(false);
            setDeviceOpen(false);
          }}
        />
        <FloatingDevice
          open={deviceOpen}
          initialHelpOpen={openHelpOnLaunch}
          config={config}
          brushSize={brushSize}
          onChangeConfig={setConfig}
          onTriggerSlot={handleTriggerSlot}
          onChangeBrushSize={handleChangeBrushSize}
          onClose={() => setDeviceOpen(false)}
          onHelpConsumed={() => setOpenHelpOnLaunch(false)}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen py-5 px-4">
      <div className="mx-auto max-w-[780px] flex flex-col gap-3.5">
        {/* Background Color Customizer Bar */}
        <div className="rounded-2xl border border-blue-100 bg-white px-3.5 py-2 text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <Palette className="h-4 w-4 text-blue-700" />
            <span>背景色カスタマイズ</span>
            <span className="font-mono-code text-[11px] font-medium text-slate-500 uppercase">
              {bgColor}
            </span>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {BG_SWATCHES.map((sw) => {
              const active = bgColor === sw.hex;
              return (
                <button
                  key={sw.hex}
                  type="button"
                  onClick={() => {
                    setBgColor(sw.hex);
                    showToast(`背景色を「${sw.label}」に変更しました`);
                  }}
                  aria-label={sw.label}
                  className={`h-6 w-6 rounded-full border border-slate-300 text-[11px] font-bold flex items-center justify-center cursor-pointer transition-transform hover:scale-105 ${
                    active ? "ring-2 ring-blue-500 ring-offset-1" : ""
                  }`}
                  style={{ backgroundColor: sw.hex, color: sw.checkColor }}
                >
                  {active ? "✓" : ""}
                </button>
              );
            })}

            <label className="inline-flex items-center gap-1.5 h-6 rounded-full border border-blue-200 bg-blue-50/70 px-2.5 text-[11px] font-semibold text-blue-700 cursor-pointer whitespace-nowrap">
              <input
                type="color"
                value={bgColor}
                onChange={(e) => setBgColor(e.target.value)}
                aria-label="カスタム背景色ピッカー"
                className="h-3.5 w-3.5 cursor-pointer border-0 bg-transparent p-0"
              />
              <span>自由選択</span>
            </label>

            <button
              type="button"
              onClick={() => {
                setBgColor("#ffffff");
                showToast("背景色をホワイトにリセットしました");
              }}
              className="h-6 rounded-lg border border-slate-300 bg-white px-2 text-[11px] font-medium text-slate-800 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
            >
              リセット
            </button>
          </div>
        </div>

        {/* CARD 1: Magma 左手デバイス */}
        <section className="rounded-2xl border border-blue-100 bg-white p-4 text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
            <h1 className="text-[19px] font-semibold tracking-tight text-slate-900 flex items-center gap-2">
              <Palette className="h-5 w-5 text-pink-500 shrink-0" />
              <span>Magma 左手デバイス</span>
            </h1>
            {landingToast && (
              <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 whitespace-nowrap">
                {landingToast}
              </span>
            )}
          </div>

          <p className="text-[12.5px] text-slate-600 mb-3 leading-relaxed">
            下の青いボタンを、ブラウザ上部のブックマークバーへドラッグ＆ドロップするだけで登録できます（現在のキー配置・行/列・テーマが自動で反映されます）。
          </p>

          <a
            ref={bookmarkletAnchorRef}
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData("text/uri-list", activeSpellCode);
              e.dataTransfer.setData("text/plain", activeSpellCode);
            }}
            onClick={(e) => {
              e.preventDefault();
              handleLaunch(false);
            }}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-500 text-[14px] font-semibold text-white hover:bg-blue-600 transition-colors mb-2.5 no-underline cursor-pointer"
          >
            <Palette className="h-4 w-4" />
            <span>Magma左手デバイス</span>
          </a>

          {/* Bookmarklet Variant Switcher (Short / Full / Cloudflare 1-line Loader) */}
          <div className="flex items-center justify-between gap-2 flex-wrap mb-2.5">
            <div className="inline-flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5 flex-wrap">
              {(
                [
                  { id: "short", label: "学タブ版（標準と同じ）" },
                  { id: "full", label: "標準版（高機能）" },
                  { id: "loader", label: "1行ローダー（CF用）" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSpellVariant(item.id)}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    spellVariant === item.id
                      ? "bg-white text-blue-700 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <span className="font-mono-code text-[11px] text-slate-500 tabular-nums">
              {activeSpellCode.length.toLocaleString()} 文字
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-2.5">
            <button
              type="button"
              onClick={handleCopySpell}
              className="h-9 rounded-[10px] border border-blue-200 bg-white px-3 text-[12px] font-semibold text-blue-700 hover:bg-blue-50 transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <ClipboardCopy className="h-3.5 w-3.5 shrink-0" />
              <span>呪文をワンタップコピー</span>
            </button>
            <button
              type="button"
              onClick={() => setShowSpellBox((v) => !v)}
              className="h-9 rounded-[10px] border border-blue-200 bg-white px-3 text-[12px] font-semibold text-blue-700 hover:bg-blue-50 transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span>{showSpellBox ? "呪文を閉じる" : "呪文を直接表示"}</span>
            </button>
          </div>

          {showSpellBox && (
            <div className="mb-2.5 flex flex-col gap-1">
              <textarea
                readOnly
                value={activeSpellCode}
                onFocus={(e) => e.currentTarget.select()}
                aria-label="ブックマークレット呪文"
                className="h-[88px] w-full rounded-[10px] border border-blue-200 bg-slate-50 p-2.5 font-mono-code text-[11px] leading-relaxed text-slate-800 resize-none focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
              {spellVariant === "loader" && (
                <p className="text-[10.5px] text-slate-500">
                  1行ローダーを使う時は「CF配布用を保存」から <code>pad.js</code> も同じ Cloudflare にアップロードしてください。Magma側のセキュリティ制限で読み込めない場合は「短縮版」または「標準版」をお使いください。
                </p>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleLaunch(false)}
              className="h-9 rounded-[10px] border border-blue-400 bg-blue-50 px-3 text-[12px] font-semibold text-blue-700 hover:bg-blue-100 transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Play className="h-3.5 w-3.5 shrink-0" />
              <span>動作＆図解をテスト</span>
            </button>
            <button
              type="button"
              onClick={() => setSplitMode(true)}
              className="h-9 rounded-[10px] border border-amber-300 bg-amber-50 px-3 text-[12px] font-semibold text-amber-800 hover:bg-amber-100 transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <LayoutGrid className="h-3.5 w-3.5 shrink-0" />
              <span>2画面用（学タブ）</span>
            </button>
            <button
              type="button"
              onClick={() => setShowExportModal(true)}
              className="h-9 rounded-[10px] border border-blue-200 bg-white px-3 text-[12px] font-semibold text-blue-700 hover:bg-blue-50 transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5 shrink-0" />
              <span>CF配布用を保存</span>
            </button>
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-2 flex-wrap pt-2 border-t border-slate-100 text-[11.5px] text-slate-500">
            <span>
              現在の構成：{config.rows}行 × {config.cols}列 + サイズカード · 倍率{" "}
              {config.scale}%
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowTestCanvas((v) => !v)}
                className="font-semibold text-blue-700 hover:underline cursor-pointer whitespace-nowrap"
              >
                {showTestCanvas
                  ? "テストキャンバスを隠す"
                  : "お絵描きテストキャンバスを表示"}
              </button>
              <button
                type="button"
                onClick={() => handleLaunch(true)}
                className="font-semibold text-blue-700 hover:underline cursor-pointer whitespace-nowrap"
              >
                全12ページ図解を開く
              </button>
            </div>
          </div>
        </section>

        {/* Optional Interactive Test Canvas */}
        {showTestCanvas && (
          <TestCanvasPanel
            ref={canvasRef}
            brushSize={brushSize ?? 16}
            onBrushSizeChange={(next) => setBrushSize(next)}
            onNotify={showToast}
          />
        )}

        {/* CARD 2: OS別 登録から起動までの使い方（学タブ対応） */}
        <DeviceGuideTabs
          onOpenSplitView={() => setSplitMode(true)}
          onSelectShortSpell={() => {
            setSpellVariant("short");
            setShowSpellBox(true);
            showToast("短縮版呪文に切り替えました");
          }}
          onSelectLoaderSpell={() => {
            setSpellVariant("loader");
            setShowSpellBox(true);
            showToast("1行ローダー版に切り替えました");
          }}
        />

        {/* CARD 3: ご利用上の注意 */}
        <section className="rounded-2xl border border-blue-100 bg-white p-4 text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <h2 className="text-[14px] font-semibold text-slate-900 mb-2 flex items-center gap-1.5">
            <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />
            <span>ご利用上の注意</span>
          </h2>
          <ul className="list-disc pl-5 text-[12px] leading-relaxed text-slate-800 flex flex-col gap-1">
            <li>
              ブラウザの「新しいタブ」や「検索画面」ではセキュリティ制限のため動きません。必ずMagmaのキャンバス画面で起動してください。
            </li>
            <li>
              以前登録したブックマークを押しても起動しない場合は、古いものを削除してから最新の「短縮版」または「標準版」を登録し直してください。
            </li>
            <li>
              キー入力が反応しない時は、キーボードが半角英数モードになっているか確認してください。
            </li>
            <li>
              設定はブラウザに自動保存されます。消えないよう「編集 ＞
              共有」から設定コード（M1）を控えておくのがおすすめです。
            </li>
            <li>
              本ツールは個人制作の非公式補助ツールです。Magma公式へのお問い合わせはお控えください。
            </li>
          </ul>
        </section>

        {/* CARD 4: Follow Card */}
        <section className="rounded-2xl border border-blue-100 bg-white p-4 text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)] text-center flex flex-col items-center gap-2.5">
          <h2 className="text-[14px] font-semibold text-blue-700">
            使ってよかったら Houdana✦ をフォロー！
          </h2>
          <p className="text-[12px] text-slate-600">
            お絵描きやArt
            Jamが快適になったら、ぜひギャラリーのフォローや応援をよろしくお願いします！
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full">
            <a
              href="https://magma.com/artist/eieieo/gallery"
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 rounded-[10px] bg-blue-500 text-[12px] font-semibold text-white hover:bg-blue-600 transition-colors inline-flex items-center justify-center gap-1.5 px-3 no-underline"
            >
              <Palette className="h-3.5 w-3.5 shrink-0" />
              <span>Magmaで Houdana✦ をフォローする</span>
              <ExternalLink className="h-3 w-3 shrink-0" />
            </a>
            <a
              href="https://booth.pm/"
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 rounded-[10px] bg-sky-500 text-[12px] font-semibold text-white hover:bg-sky-600 transition-colors inline-flex items-center justify-center gap-1.5 px-3 no-underline"
            >
              <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
              <span>BOOTHショップを見る</span>
              <ExternalLink className="h-3 w-3 shrink-0" />
            </a>
          </div>
          <div className="text-[11px] text-slate-500">
            ギャラリーURL：https://magma.com/artist/eieieo/gallery · by Houdana✦
          </div>
        </section>
      </div>

      {/* Interactive Floating Left-Hand Device (v9) */}
      <FloatingDevice
        open={deviceOpen}
        initialHelpOpen={openHelpOnLaunch}
        config={config}
        brushSize={brushSize}
        onChangeConfig={setConfig}
        onTriggerSlot={handleTriggerSlot}
        onChangeBrushSize={handleChangeBrushSize}
        onSetBrushSize={handleSetBrushSize}
        onClose={() => setDeviceOpen(false)}
        onHelpConsumed={() => setOpenHelpOnLaunch(false)}
      />

      {/* Standalone index.html Export Modal */}
      {showExportModal && (
        <ExportHtmlModal
          config={config}
          bgColor={bgColor}
          cloudflareUrl={cloudflareUrl}
          onChangeCloudflareUrl={setCloudflareUrl}
          onClose={() => setShowExportModal(false)}
          onNotify={showToast}
        />
      )}
    </div>
  );
}
