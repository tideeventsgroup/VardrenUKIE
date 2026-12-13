export const zone = "Europe/London";
export const clock = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: zone });
export const dayKey = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: zone });
export const dayLabel = (iso: string) => {
  const key = dayKey(iso), today = dayKey(new Date().toISOString()), yesterday = dayKey(new Date(Date.now() - 86_400_000).toISOString());
  if (key === today) return "Today";
  if (key === yesterday) return "Yesterday";
  return new Date(iso).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: zone });
};
export const listTime = (iso: string) => (dayKey(iso) === dayKey(new Date().toISOString()) ? clock(iso) : new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: zone }));
export const size = (bytes: number) => (bytes < 1024 * 1024 ? Math.max(1, Math.round(bytes / 1024)) + " KB" : (bytes / 1024 / 1024).toFixed(1) + " MB");
