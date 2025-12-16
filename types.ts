export interface Participant {
  id: string;
  name: string;
  department?: string;
  avatar?: string;
}

export interface Winner extends Participant {
  prizeLevel: string;
  wonAt: string; // ISO Date string
}

export enum AppMode {
  SETUP = 'SETUP',
  LOTTERY = 'LOTTERY',
}

export interface PrizeConfig {
  id: string;
  name: string;
  count: number;
  image?: string;
  color: string;
}

export const DEFAULT_PRIZES: PrizeConfig[] = [
  { id: 'grand', name: '特等奖 (Grand Prize)', count: 1, color: 'from-yellow-400 to-orange-600' },
  { id: 'first', name: '一等奖', count: 3, color: 'from-red-500 to-pink-600' },
  { id: 'second', name: '二等奖', count: 10, color: 'from-blue-400 to-indigo-600' },
  { id: 'third', name: '三等奖', count: 20, color: 'from-emerald-400 to-green-600' },
  { id: 'lucky', name: '幸运奖', count: 50, color: 'from-purple-400 to-violet-600' },
];