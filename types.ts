export interface Item {
  id: string;
  label: string;
  color: string;
  /** Вес сектора: чем больше, тем больше шанс выпадения и размер на колесе */
  weight: number;
}

export interface HistoryEntry {
  id: string;
  label: string;
  color: string;
  at: number;
}

export interface Settings {
  sound: boolean;
  autoRemove: boolean;
  /** Длительность вращения в секундах */
  duration: number;
}
