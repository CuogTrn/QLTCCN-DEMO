
import { Category } from './types';

export const EXPENSE_CATEGORIES = [
  { id: Category.DAILY_LIVING, label: 'Chi tiêu sinh hoạt hằng ngày', color: '#6366f1' },
  { id: Category.EDUCATION, label: 'Chi tiêu học tập', color: '#f59e0b' },
  { id: Category.ENTERTAINMENT, label: 'Chi tiêu giải trí & cá nhân', color: '#ec4899' },
  { id: Category.GOAL_SAVINGS, label: 'Tiết kiệm & mục tiêu', color: '#10b981' },
];

export const INCOME_CATEGORIES = [
  { id: Category.SALARY, label: 'Lương', color: '#10b981' },
  { id: Category.BONUS, label: 'Thưởng', color: '#34d399' },
  { id: Category.OTHER_INCOME, label: 'Khác', color: '#6ee7b7' },
];

// Gộp chung để tra cứu nhãn nhanh
export const ALL_CATEGORIES = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES];

export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(amount);
};

export const parseFormattedNumber = (value: string): number => {
  return Number(value.replace(/[^0-9]/g, ''));
};

export const formatNumberWithCommas = (value: string): string => {
  const numericValue = value.replace(/[^0-9]/g, '');
  if (!numericValue) return '';
  return Number(numericValue).toLocaleString('en-US');
};

export const MONTHS_LABELS = [
  'Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6',
  'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'
];

export const QUARTERS_LABELS = ['Quý 1', 'Quý 2', 'Quý 3', 'Quý 4'];
