
export enum TransactionType {
  INCOME = 'INCOME',
  EXPENSE = 'EXPENSE'
}

export enum Category {
  DAILY_LIVING = 'Sinh hoạt',
  EDUCATION = 'Học tập',
  ENTERTAINMENT = 'Giải trí & Cá nhân',
  GOAL_SAVINGS = 'Tiết kiệm & Mục tiêu',
  SALARY = 'Lương',
  BONUS = 'Thưởng',
  OTHER_INCOME = 'Khác (Thu nhập)'
}

export interface Transaction {
  id: string;
  amount: number;
  description: string;
  type: TransactionType;
  category: Category;
  date: string;
}

export interface BudgetStats {
  totalIncome: number;
  totalExpense: number;
  essentialSpent: number;
  personalSpent: number;
  savingsSpent: number;
}

export type ChartViewMode = 'MONTH' | 'QUARTER';

export type ImageSize = '1K' | '2K' | '4K';
export type AspectRatio = '1:1' | '3:4' | '4:3' | '9:16' | '16:9';
