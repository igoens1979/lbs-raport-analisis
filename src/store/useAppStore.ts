import { create } from 'zustand';
import type { ReportCategory } from '../types/report.types';

interface AppState {
  activeCategory: ReportCategory | 'ALL';
  query: string;
  setActiveCategory: (category: ReportCategory | 'ALL') => void;
  setQuery: (query: string) => void;
}

export const useAppStore = create<AppState>((set) => ({
  activeCategory: 'ALL',
  query: '',
  setActiveCategory: (activeCategory) => set({ activeCategory }),
  setQuery: (query) => set({ query }),
}));
