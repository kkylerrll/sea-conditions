"use client";

// 帳號登入（Supabase Auth）。登入只用來讓收藏跨裝置同步，不登入照樣能完整使用。
// 沒設 NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY 時 enabled = false：
// 不載入 supabase-js、不建立 client，所有登入 UI 都不顯示。
//
// 流程用 PKCE：登入完成會帶 ?code= 回 /auth/callback，由那一頁 exchangeCodeForSession。
// 所以 detectSessionInUrl 關掉，避免 supabase-js 自己也去換一次。
// 注意：PKCE 的 code verifier 存在發起登入的那個瀏覽器，Email 連結要在同一個瀏覽器開才有效。

import type { SupabaseClient } from "@supabase/supabase-js";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

export const authEnabled = SUPABASE_URL !== "" && SUPABASE_KEY !== "";

export interface AuthUser {
  id: string;
  email: string | null;
  name: string | null;
  avatarUrl: string | null;
}

interface AuthCtx {
  enabled: boolean;
  /** 已經知道有沒有登入（讀完 session）。未啟用時一開始就是 true。 */
  ready: boolean;
  user: AuthUser | null;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string) => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;
  getAccessToken: () => Promise<string | null>;
}

let clientPromise: Promise<SupabaseClient> | null = null;

/** module 層 lazy singleton；supabase-js 用動態 import，沒啟用登入時完全不會被載入。 */
export function getSupabase(): Promise<SupabaseClient> {
  if (!authEnabled) return Promise.reject(new Error("登入功能未啟用"));
  if (!clientPromise) {
    clientPromise = import("@supabase/supabase-js").then(({ createClient }) =>
      createClient(SUPABASE_URL, SUPABASE_KEY, {
        auth: {
          flowType: "pkce",
          detectSessionInUrl: false,
          persistSession: true,
          autoRefreshToken: true,
        },
      }),
    );
  }
  return clientPromise;
}

function toUser(u: {
  id: string;
  email?: string | null;
  user_metadata?: Record<string, unknown> | null;
}): AuthUser {
  const m = u.user_metadata ?? {};
  const str = (v: unknown) => (typeof v === "string" && v ? v : null);
  return {
    id: u.id,
    email: u.email ?? null,
    name: str(m.full_name) ?? str(m.name),
    avatarUrl: str(m.avatar_url) ?? str(m.picture),
  };
}

function callbackUrl(): string {
  const next = window.location.pathname + window.location.search;
  return `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
}

const DISABLED: AuthCtx = {
  enabled: false,
  ready: true,
  user: null,
  signInWithGoogle: async () => {},
  signInWithEmail: async () => ({ ok: false, error: "登入功能未啟用" }),
  signOut: async () => {},
  getAccessToken: async () => null,
};

const Ctx = createContext<AuthCtx>(DISABLED);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(!authEnabled);
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    if (!authEnabled) return;
    let cancelled = false;
    let unsubscribe: (() => void) | null = null;

    getSupabase()
      .then(async (sb) => {
        if (cancelled) return;
        const { data } = sb.auth.onAuthStateChange((_event, session) => {
          setUser(session?.user ? toUser(session.user) : null);
          setReady(true);
        });
        unsubscribe = () => data.subscription.unsubscribe();
        const { data: s } = await sb.auth.getSession();
        if (cancelled) return;
        setUser(s.session?.user ? toUser(s.session.user) : null);
        setReady(true);
      })
      .catch((e) => {
        console.warn("登入初始化失敗", e);
        if (!cancelled) setReady(true);
      });

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    const sb = await getSupabase();
    await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: callbackUrl() } });
  }, []);

  const signInWithEmail = useCallback(async (email: string) => {
    try {
      const sb = await getSupabase();
      const { error } = await sb.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: callbackUrl() },
      });
      return error ? { ok: false, error: error.message } : { ok: true };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : "寄送失敗" };
    }
  }, []);

  const signOut = useCallback(async () => {
    try {
      const sb = await getSupabase();
      await sb.auth.signOut();
    } catch (e) {
      console.warn("登出失敗", e);
    }
    setUser(null);
  }, []);

  const getAccessToken = useCallback(async () => {
    try {
      const sb = await getSupabase();
      const { data } = await sb.auth.getSession();
      return data.session?.access_token ?? null;
    } catch {
      return null;
    }
  }, []);

  const value = useMemo<AuthCtx>(
    () =>
      authEnabled
        ? { enabled: true, ready, user, signInWithGoogle, signInWithEmail, signOut, getAccessToken }
        : DISABLED,
    [ready, user, signInWithGoogle, signInWithEmail, signOut, getAccessToken],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthCtx {
  return useContext(Ctx);
}
