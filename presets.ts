import type { Item } from "./types";

export const PALETTE = [
  "#ef4444",
  "#f97316",
  "#f59e0b",
  "#84cc16",
  "#10b981",
  "#06b6d4",
  "#3b82f6",
  "#6366f1",
  "#8b5cf6",
  "#d946ef",
  "#ec4899",
  "#14b8a6",
];

export const MAX_ITEMS = 30;

export function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

export function makeItem(label: string, index: number, weight = 1): Item {
  return {
    id: uid(),
    label,
    color: PALETTE[index % PALETTE.length],
    weight,
  };
}

export function makeItems(labels: string[]): Item[] {
  return labels.map((l, i) => makeItem(l, i));
}

export interface Preset {
  id: string;
  emoji: string;
  title: string;
  labels: string[];
}

export const PRESETS: Preset[] = [
  {
    id: "prizes",
    emoji: "🎁",
    title: "Призы",
    labels: ["Приз 100", "Ничего", "Приз 500", "Ещё раз", "Приз 250", "Джекпот", "Приз 50", "Бонус"],
  },
  {
    id: "food",
    emoji: "🍕",
    title: "Что поесть",
    labels: ["Пицца", "Суши", "Бургер", "Паста", "Шаурма", "Салат", "Плов", "Пельмени"],
  },
  {
    id: "yesno",
    emoji: "🔮",
    title: "Да / Нет",
    labels: ["Да", "Нет", "Скорее да", "Скорее нет", "Спроси позже", "Определённо да"],
  },
  {
    id: "movie",
    emoji: "🎬",
    title: "Жанр кино",
    labels: ["Комедия", "Боевик", "Ужасы", "Драма", "Фантастика", "Мультфильм", "Триллер", "Романтика"],
  },
  {
    id: "dare",
    emoji: "😈",
    title: "Задания",
    labels: [
      "Спой песню",
      "Станцуй",
      "Анекдот",
      "10 приседаний",
      "Расскажи секрет",
      "Комплимент соседу",
      "Прочитай рэп",
      "Пропусти ход",
    ],
  },
  {
    id: "numbers",
    emoji: "🔢",
    title: "Числа 1–10",
    labels: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"],
  },
];

export const DEFAULT_ITEMS = (): Item[] => makeItems(PRESETS[0].labels);
