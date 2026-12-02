"use client";

import { useEffect } from "react";
import { markVisited } from "@/lib/visited";

/** 進到頁面就記一筆「來過」（不顯示任何東西），給首頁的回訪捷徑用。 */
export default function MarkVisited() {
  useEffect(() => {
    markVisited();
  }, []);
  return null;
}
