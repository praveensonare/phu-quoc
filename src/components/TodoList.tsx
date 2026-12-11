import type { Station, Todo } from "@/lib/types";
import TodoTimeline from "./TodoTimeline";

/** A station card's activity timeline; each item opens its detail popup. */
export default function TodoList({ station, onOpen }: { station: Station; onOpen: (todo: Todo) => void }) {
  if (!station.todos.length) return null;
  return <TodoTimeline todos={station.todos} onOpen={onOpen} />;
}
