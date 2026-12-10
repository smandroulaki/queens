import type { Difficulty } from './types';

export const DIFFICULTY_META: Record<
  Difficulty,
  {
    label: string;
    gridLabel: string;
    description: string;
    targetTier: 1 | 2 | 3;
    sizes: number[];
  }
> = {
  easy: {
    label: 'Easy',
    gridLabel: '7×7',
    description: 'Basic elimination & singles',
    targetTier: 1,
    sizes: [7],
  },
  medium: {
    label: 'Medium',
    gridLabel: '8×8',
    description: 'Pointing rows, cols & regions',
    targetTier: 2,
    sizes: [8],
  },
  hard: {
    label: 'Hard',
    gridLabel: '9×9 – 10×10',
    description: 'Subsets & deduction chains',
    targetTier: 3,
    sizes: [9, 10],
  },
};
