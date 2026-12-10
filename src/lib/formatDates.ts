const f = (iso: string) =>
  new Date(iso + "T00:00:00Z").toLocaleDateString("en-US", {
    month: "long", day: "numeric", year: "numeric", timeZone: "UTC",
  });

export const formatRange = (start: string, end: string) => `${f(start)} – ${f(end)}`;
