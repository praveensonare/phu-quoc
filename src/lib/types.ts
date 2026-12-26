import type { Transport } from "./transport";

export type Media = {
  id: string;
  station_id: string;
  kind: "image" | "video" | "note"; // note = caption only
  path: string | null;
  caption: string | null;
  title: string | null;
  description: string | null;
  lat: number | null; // where it was captured (device GPS, else the station)
  lng: number | null;
  loc_source: "device" | "station" | null;
  taken_date: string | null; // device-local date and time when it was added
  taken_time: string | null;
  todo_id: string | null;
  created_at: string;
  url?: string; // short-lived signed URL
};

export type Todo = {
  id: string;
  station_id: string;
  text: string;
  position: number;
  due_date: string | null; // when the activity happens (local date/time at the place)
  due_time: string | null;
  lat: number | null; // optional map location of this sub-station
  lng: number | null;
  due_end_time: string | null; // end of the time window
  actual_date: string | null; // when it really happened (device clock or set by hand)
  actual_time: string | null;
  transport: Transport | null; // how you get to this activity from the previous one
  logistics: string | null; // walking directions / practical notes
  icon_path: string | null; // card icon in the station-icons bucket
  icon_credit: { author: string; license: string; source: string } | null;
  iconUrl: string | null;
  media: Media[]; // entries added to this to-do (photos, videos, notes)
};

export type Station = {
  id: string;
  trip_id: string;
  kind: "start" | "station" | "finish";
  transport: Transport; // how you get here from the previous station
  position: number;
  name: string;
  description: string | null;
  lat: number | null;
  lng: number | null;
  icon_path: string | null;
  icon_credit: { author: string; license: string; source: string } | null;
  eta_date: string | null;
  eta_time: string | null;
  actual_date: string | null; // when we were really there (device clock with the first memory, or set by hand)
  actual_time: string | null;
  last_activity_at: string | null;
  iconUrl: string | null;
  media: Media[]; // station-level media
  todos: Todo[];
};
