import { useState } from "react";
import { BookOpen } from "lucide-react";

type DeviceTab = "pc" | "ipad" | "chromebook" | "windows";

interface DeviceGuideTabsProps {
  onOpenSplitView: () => void;
  onSelectShortSpell: () => void;
  onSelectLoaderSpell: () => void;
}

export function DeviceGuideTabs({
  onOpenSplitView,
  onSelectShortSpell,
  onSelectLoaderSpell,
}: DeviceGuideTabsProps) {
  const [tab, setTab] = useState<DeviceTab>("ipad");

  const tabs: Array<{ id: DeviceTab; label: string }> = [
    { id: "ipad", label: "iPad / 学タブ" },
    { id: "chromebook", label: "Chromebook" },
    { id: "pc", label: "PC (Chrome/Edge)" },
    { id: "windows", label: "Windows タブレット" },
  ];

  return (
    <section className="rounded-2xl border border-blue-100 bg-white p-4 text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <div className="flex items-center justify-between gap-2 flex-wrap mb-3">
        <h2 className="text-[14px] font-semibold text-blue-700 flex items-center gap-1.5">
          <BookOpen className="h-4 w-4 shrink-0" />
          <span>端末別の登録から起動までの使い方</span>
        </h2>

        <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg flex-wrap">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                tab === t.id
                  ? "bg-white text-blue-700 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === "ipad" && (
        <div className="flex flex-col gap-2 text-[12px] leading-relaxed text-slate-800">
          <ol className="flex flex-col gap-1.5 list-decimal pl-5">
            <li>
              上の呪文タブで{" "}
              <button
                type="button"
                onClick={onSelectShortSpell}
                className="font-semibold text-blue-700 underline cursor-pointer"
              >
                短縮版（推奨）
              </button>{" "}
              または{" "}
              <button
                type="button"
                onClick={onSelectLoaderSpell}
                className="font-semibold text-blue-700 underline cursor-pointer"
              >
                1行ローダー版
              </button>{" "}
              を選んで「呪文をワンタップコピー」を押します。
            </li>
            <li>
              Safari / Chrome で適当なページをブックマーク登録し、ブックマーク一覧を長押し → <strong>「編集」</strong> を開きます。
            </li>
            <li>
              URL 欄の中身を全部消してコピーした呪文を貼り付け、名前を「Magma左手」にして保存します。
            </li>
            <li>
              Magma のキャンバス画面を開いてブックマークをタップすると出現します（もう一度タップで閉じます）。
            </li>
          </ol>
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11.5px] text-amber-900 flex items-center justify-between gap-2 flex-wrap">
            <span>
              学タブで <strong>javascript:</strong> が保存できない・弾かれる場合は、2画面分割（Split View）モードがそのまま使えます。
            </span>
            <button
              type="button"
              onClick={onOpenSplitView}
              className="rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-700 cursor-pointer whitespace-nowrap"
            >
              2画面用モードを開く
            </button>
          </div>
        </div>
      )}

      {tab === "chromebook" && (
        <div className="flex flex-col gap-2 text-[12px] leading-relaxed text-slate-800">
          <ol className="flex flex-col gap-1.5 list-decimal pl-5">
            <li>
              Chrome のブックマークバーを表示します（<strong>Ctrl + Shift + B</strong>）。
            </li>
            <li>
              上の青い「Magma左手デバイス」ボタンをバーへドラッグします（ドラッグしにくい場合は{" "}
              <button
                type="button"
                onClick={onSelectShortSpell}
                className="font-semibold text-blue-700 underline cursor-pointer"
              >
                短縮版呪文
              </button>{" "}
              をコピー → バー上で右クリック →「ページを追加」のURL欄に貼り付け）。
            </li>
            <li>
              Magma のキャンバス画面を開いて登録したブックマークをクリックします。
            </li>
            <li>
              外付け／内蔵キーボードを使う時は <strong>「半角英数（あ → A）」</strong> にしてください。
            </li>
          </ol>
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11.5px] text-amber-900 flex items-center justify-between gap-2 flex-wrap">
            <span>
              学校ポリシーでブックマークレットが禁止されている場合は、画面を左右に分割して2画面用モードをご利用ください。
            </span>
            <button
              type="button"
              onClick={onOpenSplitView}
              className="rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-700 cursor-pointer whitespace-nowrap"
            >
              2画面用モードを開く
            </button>
          </div>
        </div>
      )}

      {tab === "pc" && (
        <ol className="flex flex-col gap-1.5 list-decimal pl-5 text-[12px] leading-relaxed text-slate-800">
          <li>
            ブラウザ上部のブックマークバーを表示します（Windows: <strong>Ctrl+Shift+B</strong> ／ Mac: <strong>Cmd+Shift+B</strong>）。
          </li>
          <li>
            上の青いボタン <strong>「Magma左手デバイス」</strong> をブックマークバーへそのままドラッグ＆ドロップします。
          </li>
          <li>
            Magma のキャンバス画面を開いた状態で、登録したブックマークをクリックすると出現します（もう一度押すと閉じます）。
          </li>
          <li>
            デバイス右上の「？」ボタンで、プリセット1〜6登録・M1バックアップ・Art Jam 攻略まで全12ページ図解ガイドが見られます。
          </li>
        </ol>
      )}

      {tab === "windows" && (
        <div className="flex flex-col gap-2 text-[12px] leading-relaxed text-slate-800">
          <ol className="flex flex-col gap-1.5 list-decimal pl-5">
            <li>
              Edge / Chrome でお気に入りバーを表示し、お気に入りを1件追加します。
            </li>
            <li>
              追加したお気に入りを右クリック（または長押し）→「編集」を開き、URL欄に{" "}
              <button
                type="button"
                onClick={onSelectShortSpell}
                className="font-semibold text-blue-700 underline cursor-pointer"
              >
                短縮版呪文
              </button>{" "}
              を貼り付けて保存します。
            </li>
            <li>
              Magma キャンバスを開いてタップすると出現します。反応しない場合は「編集 ＞ 共有」から設定を控えて別ブラウザでもお試しください。
            </li>
          </ol>
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11.5px] text-amber-900 flex items-center justify-between gap-2 flex-wrap">
            <span>
              Windows の「スナップ（画面分割）」で Magma の横に2画面用モードを並べても快適に使えます。
            </span>
            <button
              type="button"
              onClick={onOpenSplitView}
              className="rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-700 cursor-pointer whitespace-nowrap"
            >
              2画面用モードを開く
            </button>
          </div>
        </div>
      )}

      {/* Cloudflare-blocked school tablet fallback notice */}
      <div className="mt-3 pt-3 border-t border-slate-100 text-[11.5px] leading-relaxed text-slate-600 flex flex-col gap-1">
        <div className="font-semibold text-slate-800">
          Cloudflare（*.workers.dev）が開けない学タブの場合
        </div>
        <ul className="list-disc pl-5 flex flex-col gap-0.5">
          <li>
            <strong>完全オフラインの index.html を直接配布：</strong>生成した{" "}
            <code className="font-mono-code text-[11px]">index.html</code>{" "}
            は外部通信ゼロなので、Googleドライブ・Classroom・ファイルアプリ等から開けばネット制限下でも動作します。
          </li>
          <li>
            <strong>テキスト配布パックを使う：</strong>「CF配布用を保存」→{" "}
            <strong>オフライン配布.txt</strong> に入っている「短縮版呪文」や早見表なら、URLを開かずにコピペだけで共有できます（1行ローダーではなく必ず短縮版を使ってください）。
          </li>
          <li>
            <strong>別ドメインでミラー公開：</strong>学校フィルターで{" "}
            <code className="font-mono-code text-[11px]">workers.dev</code>{" "}
            が弾かれる場合は、同じ{" "}
            <code className="font-mono-code text-[11px]">index.html</code>{" "}
            を GitHub Pages や独自ドメインにも置いて併用できます。
          </li>
        </ul>
      </div>
    </section>
  );
}
