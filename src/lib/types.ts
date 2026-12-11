export type Media = {
  id: string;
  station_id: string;
  kind: "image" | "video";
  path: string;
  url?: string; // short-lived signed URL
};

export type Station = {
  id: string;
  trip_id: string;
  kind: "start" | "station" | "finish";
  position: number;
  name: string;
  description: string | null;
  lat: number | null;
  lng: number | null;
  icon_path: string | null;
  icon_credit: { author: string; license: string; source: string } | null;
  eta_date: string | null;
  eta_time: string | null;
  last_activity_at: string | null;
  iconUrl: string | null;
  media: Media[];
};
