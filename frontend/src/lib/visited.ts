// 回訪標記：進過 /explore 或潛點頁就記一筆時間戳，首頁據此顯示「歡迎回來」。
// 私密瀏覽或被封鎖時 localStorage 會 throw，全部包 try/catch。

const KEY = "sea-conditions:visited";

export function markVisited(): void {
  try {
    window.localStorage.setItem(KEY, String(Date.now()));
  } catch {
    // 忽略
  }
}

export function hasVisited(): boolean {
  try {
    return !!window.localStorage.getItem(KEY);
  } catch {
    return false;
  }
}
