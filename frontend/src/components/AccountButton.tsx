"use client";

// 帳號按鈕：沒設 Supabase 環境變數時整個不顯示（return null）。
// 未登入 → 「登入」按鈕，開對話框（Google／Email 連結）；已登入 → 頭像，選單有 email 與登出。
// tone="dark" 給首頁深色背景用（白字）。
import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "@/lib/auth";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function AccountButton({ tone = "light" }: { tone?: "light" | "dark" }) {
  const auth = useAuth();
  if (!auth.enabled) return null;
  // 還沒讀完 session 時先佔位，避免登入按鈕閃一下又變頭像
  if (!auth.ready) return <span className="inline-block h-11 w-11" aria-hidden="true" />;
  return auth.user ? <UserMenu tone={tone} /> : <SignInButton tone={tone} />;
}

function SignInButton({ tone }: { tone: "light" | "dark" }) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
  }, []);

  const cls =
    tone === "dark"
      ? "bg-white/15 text-white ring-1 ring-white/40 hover:bg-white/25 focus-visible:ring-white"
      : "bg-white text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50 focus-visible:ring-sky-500";

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className={`inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full px-4 text-sm font-semibold outline-none transition-colors motion-reduce:transition-none focus-visible:ring-2 ${cls}`}
      >
        登入
      </button>
      {open && <SignInDialog onClose={close} />}
    </>
  );
}

function SignInDialog({ onClose }: { onClose: () => void }) {
  const { signInWithGoogle, signInWithEmail } = useAuth();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const googleRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted) googleRef.current?.focus();
  }, [mounted]);

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") {
      e.stopPropagation();
      onClose();
      return;
    }
    // 焦點留在對話框內
    if (e.key === "Tab" && panelRef.current) {
      const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }

  async function onGoogle() {
    setError(null);
    try {
      await signInWithGoogle();
    } catch {
      setError("沒辦法開啟 Google 登入，請稍後再試。");
    }
  }

  async function onEmail(e: React.FormEvent) {
    e.preventDefault();
    if (status === "sending") return;
    setError(null);
    setStatus("sending");
    const res = await signInWithEmail(email.trim());
    if (res.ok) {
      setStatus("sent");
    } else {
      setStatus("idle");
      setError(res.error ? `寄送失敗：${res.error}` : "寄送失敗，請稍後再試。");
    }
  }

  if (!mounted) return null;

  // 用 portal 掛到 body：Header 有 backdrop-filter，會讓裡面的 fixed 元素相對 Header 定位
  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/60 p-3 sm:items-center"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={onKeyDown}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-sm rounded-2xl bg-white p-5 text-slate-800 shadow-lift"
        style={{ marginBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id={titleId} className="text-lg font-bold text-slate-900">
            登入
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉"
            className="-mr-2 -mt-2 flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg text-slate-500 outline-none hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              <path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <button
          ref={googleRef}
          type="button"
          onClick={onGoogle}
          className="mt-3 flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-white text-sm font-semibold text-slate-800 outline-none ring-1 ring-slate-300 hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.5 17.7 9.5 24 9.5z" />
            <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z" />
            <path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 010-9.4l-7.9-6.1a24 24 0 000 21.6l7.9-6.1z" />
            <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
          </svg>
          用 Google 登入
        </button>

        <div className="my-4 flex items-center gap-3 text-xs text-slate-500" aria-hidden="true">
          <span className="h-px flex-1 bg-slate-200" />或
          <span className="h-px flex-1 bg-slate-200" />
        </div>

        <form onSubmit={onEmail} className="space-y-2">
          <label htmlFor={`${titleId}-email`} className="block text-sm font-semibold text-slate-700">
            Email
          </label>
          <input
            id={`${titleId}-email`}
            type="email"
            required
            autoComplete="email"
            inputMode="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={status === "sent"}
            placeholder="you@example.com"
            className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-base text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:bg-slate-100"
          />
          <button
            type="submit"
            disabled={status !== "idle" || email.trim() === ""}
            className="min-h-11 w-full cursor-pointer rounded-full bg-sky-700 text-sm font-semibold text-white outline-none hover:bg-sky-800 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {status === "sending" ? "寄送中…" : "寄登入連結"}
          </button>
          <p role="status" className="min-h-5 text-sm text-slate-700">
            {status === "sent" ? "已寄出，請到信箱點連結。" : ""}
          </p>
          {error && (
            <p role="alert" className="text-sm text-rose-700">
              {error}
            </p>
          )}
        </form>

        <p className="mt-2 text-xs leading-relaxed text-slate-600">
          登入後收藏會跟著帳號，換裝置也在。
          <Link href="/privacy" className="ml-1 font-semibold text-ocean-700 underline underline-offset-2">
            隱私說明
          </Link>
        </p>
      </div>
    </div>,
    document.body,
  );
}

function UserMenu({ tone }: { tone: "light" | "dark" }) {
  const { user, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent | TouchEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!user) return null;
  const initial = (user.email ?? user.name ?? "?").trim().charAt(0).toUpperCase();
  const ring = tone === "dark" ? "focus-visible:ring-white" : "focus-visible:ring-sky-500";

  return (
    <div ref={wrapRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={menuId}
        aria-label="帳號選單"
        className={`flex h-11 w-11 cursor-pointer items-center justify-center rounded-full outline-none focus-visible:ring-2 ${ring}`}
      >
        {user.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={user.avatarUrl}
            alt=""
            referrerPolicy="no-referrer"
            className="h-9 w-9 rounded-full object-cover ring-1 ring-black/10"
          />
        ) : (
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-sky-700 text-sm font-bold text-white">
            {initial}
          </span>
        )}
      </button>
      {open && (
        <div
          id={menuId}
          className="absolute right-0 top-full z-50 mt-1 w-60 rounded-xl bg-white p-2 text-slate-800 shadow-lift ring-1 ring-slate-200"
        >
          <p className="truncate px-3 py-2 text-sm text-slate-600">{user.email ?? user.name}</p>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              void signOut();
            }}
            className="min-h-11 w-full cursor-pointer rounded-lg px-3 text-left text-sm font-semibold outline-none hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            登出
          </button>
        </div>
      )}
    </div>
  );
}
