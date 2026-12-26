import { useMemo, useRef, useState } from "react";
import { Check, Copy, Download, X } from "lucide-react";
import { DeviceConfig } from "../types/device";
import {
  buildExternalPadJs,
  buildOfflineDistributionText,
  normalizeBaseUrl,
} from "../utils/bookmarklet";
import {
  buildStandaloneHelpHtml,
  buildStandaloneHtml,
} from "../utils/standaloneExport";

interface ExportHtmlModalProps {
  config: DeviceConfig;
  bgColor: string;
  cloudflareUrl: string;
  onChangeCloudflareUrl: (url: string) => void;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export function ExportHtmlModal({
  config,
  bgColor,
  cloudflareUrl,
  onChangeCloudflareUrl,
  onClose,
  onNotify,
}: ExportHtmlModalProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [fileTab, setFileTab] = useState<"index" | "padjs" | "help" | "offline">("index");
  const [copied, setCopied] = useState(false);

  const cleanHost = normalizeBaseUrl(cloudflareUrl);

  const htmlSource = useMemo(
    () => buildStandaloneHtml(config, bgColor, cloudflareUrl),
    [config, bgColor, cloudflareUrl]
  );

  const padJsSource = useMemo(
    () => buildExternalPadJs(config, `${cleanHost}/help.html`),
    [config, cleanHost]
  );

  const helpHtmlSource = useMemo(() => buildStandaloneHelpHtml(), []);

  const offlineTextSource = useMemo(
    () => buildOfflineDistributionText(config),
    [config]
  );

  const activeSource =
    fileTab === "index"
      ? htmlSource
      : fileTab === "padjs"
        ? padJsSource
        : fileTab === "help"
          ? helpHtmlSource
          : offlineTextSource;
  const activeFilename =
    fileTab === "index"
      ? "index.html"
      : fileTab === "padjs"
        ? "pad.js"
        : fileTab === "help"
          ? "help.html"
          : "magma-offline-pack.txt";
  const activeMime =
    fileTab === "index" || fileTab === "help"
      ? "text/html;charset=utf-8"
      : fileTab === "padjs"
        ? "application/javascript;charset=utf-8"
        : "text/plain;charset=utf-8";

  const handleCopyAll = async () => {
    try {
      textareaRef.current?.focus();
      textareaRef.current?.select();
      await navigator.clipboard.writeText(activeSource);
      setCopied(true);
      onNotify(`${activeFilename} のソースをコピーしました`);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      textareaRef.current?.focus();
      textareaRef.current?.select();
      setCopied(true);
      onNotify("ソースを全選択しました（Ctrl+Cでコピー）");
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownload = () => {
    try {
      const blob = new Blob([activeSource], { type: activeMime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = activeFilename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      onNotify(`${activeFilename} のダウンロードを開始しました`);
    } catch {
      onNotify("コピーボタンから保存してください");
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100000] bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[620px] max-h-[92vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 text-slate-800 shadow-2xl flex flex-col gap-3"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Cloudflare 配布ファイル出力ガイド"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-medium text-blue-700">
              Cloudflare Workers &amp; Pages 配布用
            </div>
            <h2 className="mt-0.5 text-[17px] font-bold text-slate-900">
              配布用 index.html ＆ pad.js を保存
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="保存ガイドを閉じる"
            className="h-8 w-8 shrink-0 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center hover:bg-slate-200 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Cloudflare URL input */}
        <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-3 flex flex-col gap-1.5">
          <label className="text-[11.5px] font-semibold text-blue-800">
            公開先の Cloudflare URL（1行ローダー呪文に反映されます）
          </label>
          <input
            type="url"
            value={cloudflareUrl}
            onChange={(e) => onChangeCloudflareUrl(e.target.value)}
            placeholder="https://shy-breeze-2301.nikocyan2023.workers.dev"
            className="h-8 w-full rounded-lg border border-blue-200 bg-white px-2.5 font-mono-code text-[11.5px] text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
          <p className="text-[10.5px] text-slate-600">
            2画面用モードの直リンク：{" "}
            <code className="font-mono-code text-blue-700">
              {cleanHost}/?mode=split
            </code>
          </p>
        </div>

        {/* File Switch Tabs */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg">
            <button
              type="button"
              onClick={() => setFileTab("index")}
              className={`px-3 py-1.5 text-[11.5px] font-semibold rounded-md cursor-pointer whitespace-nowrap ${
                fileTab === "index"
                  ? "bg-white text-blue-700 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              index.html（本体・全部入り）
            </button>
            <button
              type="button"
              onClick={() => setFileTab("padjs")}
              className={`px-3 py-1.5 text-[11.5px] font-semibold rounded-md cursor-pointer whitespace-nowrap ${
                fileTab === "padjs"
                  ? "bg-white text-blue-700 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              pad.js（CFローダー）
            </button>
            <button
              type="button"
              onClick={() => setFileTab("help")}
              className={`px-3 py-1.5 text-[11.5px] font-semibold rounded-md cursor-pointer whitespace-nowrap ${
                fileTab === "help"
                  ? "bg-white text-indigo-700 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              help.html（図解12枚）
            </button>
            <button
              type="button"
              onClick={() => setFileTab("offline")}
              className={`px-3 py-1.5 text-[11.5px] font-semibold rounded-md cursor-pointer whitespace-nowrap ${
                fileTab === "offline"
                  ? "bg-white text-amber-800 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              オフライン配布.txt（CF不要）
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownload}
              className="h-8 inline-flex items-center gap-1.5 rounded-lg bg-blue-500 px-3 text-xs font-semibold text-white hover:bg-blue-600 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{activeFilename} を保存</span>
            </button>
            <button
              type="button"
              onClick={handleCopyAll}
              className="h-8 inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 text-xs font-semibold text-white hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>{copied ? "コピー完了" : "全選択コピー"}</span>
            </button>
          </div>
        </div>

        {fileTab === "offline" ? (
          <ol className="text-[11.5px] leading-relaxed text-slate-700 flex flex-col gap-1 list-decimal pl-5">
            <li>
              <strong>Cloudflare（*.workers.dev）に接続できない学タブ向け</strong>の配布テキストです（外部通信ゼロ）。
            </li>
            <li>
              「全選択コピー」または <code>magma-offline-pack.txt</code> を Googleドライブ・Classroom・SNS・BOOTH・メモ等でそのまま配れます。
            </li>
            <li>
              同梱の <code>index.html</code> や <code>help.html</code> 自体も外部通信ゼロのため、端末に保存して直接開けばオフラインで使えます。
            </li>
          </ol>
        ) : fileTab === "help" ? (
          <ol className="text-[11.5px] leading-relaxed text-slate-700 flex flex-col gap-1 list-decimal pl-5">
            <li>
              <strong>全12ページの図解ヘルプ（SVG内蔵・外部通信ゼロ）</strong>だけの独立したHTMLファイルです。
            </li>
            <li>
              Cloudflare の同じフォルダに置くと <code>{cleanHost}/help.html</code> から直接開かれ、Googleドライブや端末保存でもそのまま閲覧できます。
            </li>
            <li>
              ブックマークレットの「？」ボタンを押した時のリンク先にも使われるため、呪文本体を大幅に軽くできます。
            </li>
          </ol>
        ) : (
          <ol className="text-[11.5px] leading-relaxed text-slate-700 flex flex-col gap-1 list-decimal pl-5">
            <li>
              <strong>{fileTab === "index" ? "index.html" : "pad.js"}</strong> を保存します（<code>help.html</code> も同じフォルダに置くのがおすすめです）。
            </li>
            <li>
              Cloudflare の <strong>Workers &amp; Pages → New deployment</strong> から、フォルダごとアップロードします。
            </li>
            <li>
              {fileTab === "index"
                ? "外部通信ゼロの自己完結ファイルです。公開URLでも、そのままローカル保存して開くオフライン配布でも動作します。"
                : "pad.js を置くと、超短い1行ローダー呪文で Magma 上にフル機能パッドを読み込めます（※CFがブロックされる学タブには短縮版／標準版を配布してください）。"}
            </li>
          </ol>
        )}

        <textarea
          ref={textareaRef}
          readOnly
          value={activeSource}
          aria-label={`${activeFilename} のソースコード`}
          className="h-[190px] w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono-code text-[11px] leading-relaxed text-slate-800 resize-none focus:outline-none focus:ring-2 focus:ring-blue-400"
        />

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="h-8 rounded-full bg-slate-800 px-5 text-xs font-semibold text-white hover:bg-slate-700 cursor-pointer"
          >
            閉じる
          </button>
        </div>
      </div>
    </div>
  );
}
