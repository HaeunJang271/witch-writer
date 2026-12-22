const dateFormat = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "long",
  day: "numeric",
});

export const formatDate = (iso: string) => dateFormat.format(new Date(iso));

export const excerpt = (content: string, length = 160) =>
  content.replace(/\s+/g, " ").trim().slice(0, length);
