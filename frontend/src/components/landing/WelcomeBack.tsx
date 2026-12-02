"use client";

// 首頁第一章的回訪捷徑：來過（/explore、潛點頁）或已登入的人，換成「歡迎回來」＋
// 收藏潛點捷徑＋「直接看海況 →」。第一次來的人（以及 SSR／hydration 第一次繪製）
// 看到的是 children（原本的「開始使用」按鈕），mount 後才決定，避免 hydration 不一致。
// 不自動跳轉。
import Link from "next/link";
import { useEffect, useState } from "react";
import { getLocations, getMyFavorites } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { readStoredFavorites } from "@/lib/favorites";
import { hasVisited } from "@/lib/visited";

const MAX_SHORTCUTS = 4;

export default function WelcomeBack({ children }: { children: React.ReactNode }) {
  const { user, ready, getAccessToken } = useAuth();
  const [visited, setVisited] = useState(false);
  const [favSlugs, setFavSlugs] = useState<string[]>([]);
  const [names, setNames] = useState<Record<string, string> | null>(null);

  useEffect(() => {
    setVisited(hasVisited());
    setFavSlugs(readStoredFavorites());
  }, []);

  // 已登入：把伺服器上的收藏排在前面（新裝置本機還是空的時也有捷徑）
  const userId = user?.id ?? null;
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    (async () => {
      try {
        const token = await getAccessToken();
        if (!token) return;
        const remote = await getMyFavorites(token);
        if (!cancelled) setFavSlugs((local) => Array.from(new Set([...remote, ...local])));
      } catch {
        // 取不到就只用本機收藏
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, getAccessToken]);

  const wanted = favSlugs.slice(0, 20).join(",");
  const show = visited || (ready && !!user);
  useEffect(() => {
    if (!show || !wanted) return;
    let cancelled = false;
    getLocations()
      .then((locs) => {
        if (!cancelled) setNames(Object.fromEntries(locs.map((l) => [l.slug, l.name])));
      })
      .catch(() => {
        // 取不到名稱就不顯示捷徑那一塊
      });
    return () => {
      cancelled = true;
    };
  }, [show, wanted]);

  if (!show) return <>{children}</>;

  const shortcuts = names ? favSlugs.filter((s) => names[s]).slice(0, MAX_SHORTCUTS) : [];
  const who = user?.name ?? user?.email ?? null;

  return (
    <div className="welcome-back">
      <p className="welcome-back-title">歡迎回來{who ? `，${who}` : ""}</p>
      {shortcuts.length > 0 && names && (
        <ul className="welcome-back-list" aria-label="你收藏的潛點">
          {shortcuts.map((slug) => (
            <li key={slug}>
              <Link href={`/spots/${slug}`} className="welcome-chip">
                {names[slug]}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Link href="/explore" className="chapter-cta">
        直接看海況 →
      </Link>
    </div>
  );
}
