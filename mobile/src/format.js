export function money(v) {
  const n = Number(v);
  if (v === null || v === undefined || v === "" || Number.isNaN(n)) return "-";
  return "৳ " + n.toLocaleString("en-US", { maximumFractionDigits: 2 });
}
export function shortDate(v) {
  if (!v) return "-";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return String(v);
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}
export function monthKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
export function monthRange(key) {
  const [y, m] = key.split("-").map(Number);
  const last = new Date(y, m, 0).getDate();
  return { from: `${key}-01`, to: `${key}-${String(last).padStart(2, "0")}` };
}
export function monthLabel(key) {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
}
export function shiftMonth(key, delta) {
  const [y, m] = key.split("-").map(Number);
  return monthKey(new Date(y, m - 1 + delta, 1));
}
export function humanize(key) {
  return key.replace(/([A-Z])/g, " $1").replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
}
export function toneFor(status = "") {
  const s = String(status).toUpperCase();
  if (["PAID", "ACTIVE", "APPROVED", "COMPLETED", "COMPLETE", "PRESENT", "DONE", "IN_STOCK", "ACCEPTED"].includes(s)) return "ok";
  if (["PENDING", "OPEN", "DRAFT", "LEAVE", "IN_REVIEW", "PARTIALLY_PAID", "ONGOING", "QUOTED"].includes(s)) return "warn";
  if (["VOID", "REJECTED", "ABSENT", "CANCELLED", "SUSPENDED", "FAILED", "LOW"].includes(s)) return "bad";
  return "info";
}
