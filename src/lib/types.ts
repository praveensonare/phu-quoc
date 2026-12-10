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
  media: Media[];
};
