const dateFmt = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: process.env.NEXT_PUBLIC_SITE_TIMEZONE || "Asia/Jakarta",
});
const dateTimeFmt = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: process.env.NEXT_PUBLIC_SITE_TIMEZONE || "Asia/Jakarta",
});

export const formatDate = (d: Date | null) => (d ? dateFmt.format(d) : "");
export const formatDateTime = (d: Date | null) => (d ? `${dateTimeFmt.format(d)} WIB` : "");

export function readingMinutes(markdown: string) {
  return Math.max(1, Math.round(markdown.split(/\s+/).length / 200));
}
