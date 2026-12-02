"use client";

// 登入完成後的落地頁：Google／Email 連結都會帶 ?code= 回到這裡，換成 session 再導回原本的頁面。
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { authEnabled, getSupabase } from "@/lib/auth";
import { safeNextPath } from "@/lib/authPaths";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  // dev 的 StrictMode 會跑兩次 effect，code 只能換一次
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const params = new URLSearchParams(window.location.search);
    const next = safeNextPath(params.get("next"));

    if (!authEnabled) {
      setError("登入功能尚未啟用。");
      return;
    }
    const providerError = params.get("error_description") ?? params.get("error");
    if (providerError) {
      setError(providerError);
      return;
    }

    (async () => {
      try {
        const sb = await getSupabase();
        const code = params.get("code");
        if (code) {
          const { error: err } = await sb.auth.exchangeCodeForSession(code);
          if (err) throw err;
        } else {
          const { data } = await sb.auth.getSession();
          if (!data.session) throw new Error("連結裡沒有登入資訊，請重新登入。");
        }
        router.replace(next);
      } catch (e) {
        const msg = e instanceof Error ? e.message : "登入失敗";
        setError(`${msg}（Email 連結要在寄出的同一個瀏覽器開啟才有效）`);
      }
    })();
  }, [router]);

  return (
    <main className="mx-auto flex min-h-[50vh] max-w-md flex-col items-center justify-center gap-4 text-center">
      {error ? (
        <>
          <h1 className="text-xl font-bold text-slate-900">登入沒有成功</h1>
          <p className="text-sm text-slate-600">{error}</p>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center rounded-full bg-sky-700 px-5 text-sm font-semibold text-white outline-none hover:bg-sky-800 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2"
          >
            回首頁
          </Link>
        </>
      ) : (
        <p role="status" className="text-sm text-slate-600">
          登入中…
        </p>
      )}
    </main>
  );
}
