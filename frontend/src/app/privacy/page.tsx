import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "隱私說明 — 海況去不去" };

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl space-y-6 pb-8">
      <h1 className="text-2xl font-extrabold text-slate-900">隱私說明</h1>
      <p className="text-sm leading-relaxed text-slate-700">
        海況去不去不需要登入就能完整使用。登入是選配，只為了讓你的收藏跟著帳號、換裝置也在。
      </p>
      <section className="space-y-2">
        <h2 className="text-lg font-bold text-slate-900">我們存什麼</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-slate-700">
          <li>登入用的 email（用 Google 登入時是 Google 帳號的 email，另外可能帶有顯示名稱與頭像網址）。</li>
          <li>你收藏的潛點清單。</li>
        </ul>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-bold text-slate-900">我們不做什麼</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-slate-700">
          <li>不寄行銷信，只會在你要求時寄一封登入連結。</li>
          <li>不把你的資料賣給或分享給第三方，也不用來追蹤你。</li>
        </ul>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-bold text-slate-900">資料放在哪</h2>
        <p className="text-sm leading-relaxed text-slate-700">
          帳號與登入由 Supabase 處理，收藏清單存在同一個 Supabase 資料庫。沒登入時，收藏只存在你自己瀏覽器的 localStorage。
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-bold text-slate-900">刪除帳號</h2>
        <p className="text-sm leading-relaxed text-slate-700">
          想刪除帳號與收藏資料，請到{" "}
          <a
            href="https://github.com/kkylerrll/sea-conditions/issues"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-ocean-700 underline underline-offset-2"
          >
            GitHub issues
          </a>{" "}
          留言聯絡，不用附上密碼或其他敏感資料。
        </p>
      </section>
      <Link href="/" className="inline-block text-sm font-semibold text-ocean-700 underline underline-offset-2">
        回首頁
      </Link>
    </main>
  );
}
