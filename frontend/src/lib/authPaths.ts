// 登入完成後要導回哪裡。只接受站內路徑：以 / 開頭、但不能是 // 或 /\ 開頭
// （瀏覽器會把這兩種當成別的網站），避免 open redirect。其他一律回首頁。

export function safeNextPath(raw: string | null | undefined): string {
  if (!raw) return "/";
  if (!raw.startsWith("/")) return "/";
  if (raw.startsWith("//") || raw.startsWith("/\\")) return "/";
  // 控制字元（換行、tab）可被用來繞過前綴檢查
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f]/.test(raw)) return "/";
  return raw;
}
