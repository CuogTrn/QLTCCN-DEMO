
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Plus, 
  Trash2, 
  TrendingUp, 
  TrendingDown, 
  Wallet, 
  BarChart3, 
  PieChart as PieIcon,
  X,
  ChevronDown,
  AlertCircle,
  Calendar
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  Legend 
} from 'recharts';
import { 
  Transaction, 
  TransactionType, 
  Category, 
  BudgetStats, 
  ChartViewMode 
} from './types';
import { 
  EXPENSE_CATEGORIES, 
  INCOME_CATEGORIES,
  ALL_CATEGORIES,
  formatCurrency, 
  formatNumberWithCommas, 
  parseFormattedNumber,
  MONTHS_LABELS,
  QUARTERS_LABELS
} from './constants';

const STORAGE_KEY = 'personal_finance_data_v1';

const App: React.FC = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [showModal, setShowModal] = useState(false);
  
  // Form state
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<TransactionType>(TransactionType.EXPENSE);
  const [category, setCategory] = useState<Category>(Category.DAILY_LIVING);
  const [showDropdown, setShowDropdown] = useState(false);
  const [chartMode, setChartMode] = useState<ChartViewMode>('MONTH');
  const [activeChart, setActiveChart] = useState<'BAR' | 'PIE'>('BAR');
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());

  // Long press state for deletion
  const [activeDeleteId, setActiveDeleteId] = useState<string | null>(null);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Tự động chuyển đổi danh mục mặc định khi thay đổi loại giao dịch
  useEffect(() => {
    if (type === TransactionType.EXPENSE) {
      setCategory(Category.DAILY_LIVING);
    } else {
      setCategory(Category.SALARY);
    }
  }, [type]);

  // Load data
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        setTransactions(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load data", e);
      }
    }
  }, []);

  // Save data
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
  }, [transactions]);

  // Handle Long Press Logic
  const handlePressStart = (id: string) => {
    if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
    
    longPressTimerRef.current = setTimeout(() => {
      setActiveDeleteId(id);
      if (window.navigator.vibrate) {
        window.navigator.vibrate(50); // Phản hồi rung nhẹ
      }
    }, 2000); // 2 giây theo yêu cầu
  };

  const handlePressEnd = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  // Logic gộp danh mục theo quy tắc 50/30/20
  const stats: BudgetStats = useMemo(() => {
    return transactions.reduce((acc, t) => {
      if (t.type === TransactionType.INCOME) {
        acc.totalIncome += t.amount;
      } else {
        acc.totalExpense += t.amount;
        if (t.category === Category.DAILY_LIVING) {
          acc.essentialSpent += t.amount;
        } else if (t.category === Category.EDUCATION || t.category === Category.ENTERTAINMENT) {
          acc.personalSpent += t.amount;
        } else if (t.category === Category.GOAL_SAVINGS) {
          acc.savingsSpent += t.amount;
        }
      }
      return acc;
    }, { totalIncome: 0, totalExpense: 0, essentialSpent: 0, personalSpent: 0, savingsSpent: 0 });
  }, [transactions]);

  const chartData = useMemo(() => {
    if (chartMode === 'MONTH') {
      return MONTHS_LABELS.map((label, index) => {
        const monthTransactions = transactions.filter(t => {
          const d = new Date(t.date);
          return d.getFullYear() === selectedYear && d.getMonth() === index;
        });
        
        const income = monthTransactions
          .filter(t => t.type === TransactionType.INCOME)
          .reduce((sum, t) => sum + t.amount, 0);
        const expense = monthTransactions
          .filter(t => t.type === TransactionType.EXPENSE)
          .reduce((sum, t) => sum + t.amount, 0);
          
        return { name: label, thu: income, chi: expense };
      });
    } else {
      return QUARTERS_LABELS.map((label, index) => {
        const quarterMonths = [index * 3, index * 3 + 1, index * 3 + 2];
        const quarterTransactions = transactions.filter(t => {
          const d = new Date(t.date);
          return d.getFullYear() === selectedYear && quarterMonths.includes(d.getMonth());
        });

        const income = quarterTransactions
          .filter(t => t.type === TransactionType.INCOME)
          .reduce((sum, t) => sum + t.amount, 0);
        const expense = quarterTransactions
          .filter(t => t.type === TransactionType.EXPENSE)
          .reduce((sum, t) => sum + t.amount, 0);
          
        return { name: label, thu: income, chi: expense };
      });
    }
  }, [transactions, chartMode, selectedYear]);

  const pieData = useMemo(() => {
    const total = stats.totalIncome + stats.totalExpense;
    if (total === 0) return [
      { name: 'Chưa có dữ liệu', value: 1, color: '#e2e8f0', percent: 0 }
    ];
    return [
      { 
        name: 'Thu nhập', 
        value: stats.totalIncome, 
        color: '#10b981', 
        percent: stats.totalIncome / (stats.totalIncome + stats.totalExpense)
      },
      { 
        name: 'Chi tiêu', 
        value: stats.totalExpense, 
        color: '#f43f5e', 
        percent: stats.totalExpense / (stats.totalIncome + stats.totalExpense)
      }
    ];
  }, [stats]);

  const handleAddTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFormattedNumber(amount);
    if (!numericAmount) return;

    const finalDescription = description.trim() || ALL_CATEGORIES.find(c => c.id === category)?.label || 'Giao dịch mới';

    const newTransaction: Transaction = {
      id: crypto.randomUUID(),
      amount: numericAmount,
      description: finalDescription,
      type,
      category,
      date: new Date().toISOString(),
    };

    setTransactions([newTransaction, ...transactions]);
    setAmount('');
    setDescription('');
    setShowDropdown(false);
  };

  const deleteTransaction = (id: string) => {
    setTransactions(transactions.filter(t => t.id !== id));
    if (activeDeleteId === id) setActiveDeleteId(null);
  };

  const clearAllData = () => {
    setTransactions([]);
    setShowModal(false);
  };

  const budgetLimits = {
    essential: stats.totalIncome * 0.5,
    personal: stats.totalIncome * 0.3,
    savings: stats.totalIncome * 0.2,
  };

  const years = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const transYears = transactions.map(t => new Date(t.date).getFullYear());
    const uniqueYears = Array.from(new Set([currentYear, ...transYears])).sort((a, b) => b - a);
    return uniqueYears;
  }, [transactions]);

  const renderCustomizedLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }: any) => {
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const RADIAN = Math.PI / 180;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    if (!percent || percent === 0) return null;

    return (
      <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" className="text-[12px] font-bold">
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    );
  };

  const currentCategories = type === TransactionType.EXPENSE ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;

  return (
    <div className="min-h-screen pb-12 bg-slate-50 relative" onClick={() => setActiveDeleteId(null)}>
      {/* Header */}
      <header className="max-w-4xl mx-auto px-4 pt-12 text-center">
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight text-[#1E293B]">
          Quản Lý Tài Chính Cá Nhân
        </h1>
      </header>

      <main className="max-w-4xl mx-auto px-4 pt-12 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
        {/* Balance Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="glass rounded-[32px] p-6 shadow-sm border border-white/50">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 bg-indigo-50 rounded-2xl text-indigo-600">
                <Wallet size={20} />
              </div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Số dư</span>
            </div>
            <h3 className="text-2xl font-bold text-slate-800">{formatCurrency(stats.totalIncome - stats.totalExpense)}</h3>
          </div>
          <div className="glass rounded-[32px] p-6 shadow-sm border border-white/50">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 bg-emerald-50 rounded-2xl text-emerald-600">
                <TrendingUp size={20} />
              </div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Thu nhập</span>
            </div>
            <h3 className="text-2xl font-bold text-emerald-600">{formatCurrency(stats.totalIncome)}</h3>
          </div>
          <div className="glass rounded-[32px] p-6 shadow-sm border border-white/50">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 bg-rose-50 rounded-2xl text-rose-600">
                <TrendingDown size={20} />
              </div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Chi tiêu</span>
            </div>
            <h3 className="text-2xl font-bold text-rose-600">{formatCurrency(stats.totalExpense)}</h3>
          </div>
        </div>

        {/* Form & Budget Rules */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className={`lg:col-span-5 relative ${showDropdown ? 'z-[9999]' : 'z-10'}`}>
            <div className="glass rounded-[32px] p-8 shadow-sm border border-white/50 h-full">
              <h2 className="text-xl font-bold mb-6 flex items-center gap-2 text-[#1E293B]">
                <Plus className="text-indigo-600" size={24} />
                Giao dịch mới
              </h2>
              <form onSubmit={handleAddTransaction} className="space-y-4">
                <div className="flex bg-slate-100 p-1 rounded-2xl">
                  <button 
                    type="button"
                    onClick={() => setType(TransactionType.EXPENSE)}
                    className={`flex-1 py-2 rounded-xl text-sm font-bold transition-all ${type === TransactionType.EXPENSE ? 'bg-white shadow-sm text-rose-600' : 'text-slate-500'}`}
                  >
                    Chi tiêu
                  </button>
                  <button 
                    type="button"
                    onClick={() => setType(TransactionType.INCOME)}
                    className={`flex-1 py-2 rounded-xl text-sm font-bold transition-all ${type === TransactionType.INCOME ? 'bg-white shadow-sm text-emerald-600' : 'text-slate-500'}`}
                  >
                    Thu nhập
                  </button>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 ml-2 uppercase">Số tiền (VND)</label>
                  <input 
                    type="text"
                    value={amount}
                    onChange={(e) => setAmount(formatNumberWithCommas(e.target.value))}
                    placeholder="500,000"
                    className="w-full bg-slate-50 border-none rounded-2xl p-4 text-xl font-bold focus:ring-2 focus:ring-indigo-500 transition-all outline-none text-[#2D3848]"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 ml-2 uppercase">Ghi chú (Không bắt buộc)</label>
                  <input 
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder={type === TransactionType.INCOME ? "Lương" : "VD: Mua trà sữa..."}
                    className="w-full bg-slate-50 border-none rounded-2xl p-4 text-sm focus:ring-2 focus:ring-indigo-500 transition-all outline-none text-[#2D3848]"
                  />
                </div>

                <div className="space-y-1 relative z-[9999]">
                  <label className="text-xs font-bold text-slate-400 ml-2 uppercase">Danh mục</label>
                  <div 
                    onClick={(e) => { e.stopPropagation(); setShowDropdown(!showDropdown); }}
                    className="w-full bg-slate-50 rounded-2xl p-4 flex items-center justify-between cursor-pointer hover:bg-slate-100 transition-all border border-transparent hover:border-indigo-100"
                  >
                    <span className="text-sm font-medium text-[#2D3848] truncate">
                      {ALL_CATEGORIES.find(c => c.id === category)?.label || 'Chọn danh mục'}
                    </span>
                    <ChevronDown size={18} className={`flex-shrink-0 transition-transform duration-300 ${showDropdown ? 'rotate-180' : ''}`} />
                  </div>
                  
                  {showDropdown && (
                    <div className="absolute top-full left-0 right-0 mt-2 glass rounded-2xl p-2 z-[9999] shadow-2xl border border-slate-100 animate-in fade-in slide-in-from-top-2 duration-200 origin-top">
                      {currentCategories.map((cat) => (
                        <div 
                          key={cat.id}
                          onClick={() => { setCategory(cat.id); setShowDropdown(false); }}
                          className={`p-3 rounded-xl cursor-pointer text-sm font-medium transition-all ${category === cat.id ? 'bg-indigo-600 text-white' : 'hover:bg-indigo-50 text-[#2D3848]'}`}
                        >
                          {cat.label}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <button 
                  type="submit"
                  className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-bold shadow-lg shadow-indigo-200 hover:bg-indigo-700 active:scale-[0.98] transition-all mt-4 relative z-0"
                >
                  Thêm Giao Dịch
                </button>
              </form>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="glass rounded-[32px] p-8 shadow-sm border border-white/50 h-full">
              <h2 className="text-xl font-bold mb-6 flex items-center gap-2 text-[#1E293B]">
                <BarChart3 className="text-indigo-600" size={24} />
                Quy tắc 50/30/20
              </h2>
              <div className="space-y-8">
                <div className="space-y-2">
                  <div className="flex justify-between items-end">
                    <div>
                      <p className="text-sm font-bold text-slate-800">Thiết yếu (50%)</p>
                      <p className="text-xs text-slate-400">Hạn mức: {formatCurrency(budgetLimits.essential)}</p>
                    </div>
                    <div className="text-right">
                      <p className={`text-sm font-bold ${stats.essentialSpent > budgetLimits.essential && budgetLimits.essential > 0 ? 'text-rose-600' : 'text-slate-800'}`}>
                        {formatCurrency(stats.essentialSpent)}
                      </p>
                      <p className="text-xs text-slate-400">{budgetLimits.essential > 0 ? Math.round((stats.essentialSpent / budgetLimits.essential) * 100) : 0}% đã dùng</p>
                    </div>
                  </div>
                  <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all duration-1000 ease-out ${stats.essentialSpent > budgetLimits.essential && budgetLimits.essential > 0 ? 'bg-rose-500 animate-pulse' : 'bg-indigo-500'}`}
                      style={{ width: `${Math.min((stats.essentialSpent / (budgetLimits.essential || 1)) * 100, 100)}%` }}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-end">
                    <div>
                      <p className="text-sm font-bold text-slate-800">Cá nhân (30%)</p>
                      <p className="text-xs text-slate-400">Hạn mức: {formatCurrency(budgetLimits.personal)}</p>
                    </div>
                    <div className="text-right">
                      <p className={`text-sm font-bold ${stats.personalSpent > budgetLimits.personal && budgetLimits.personal > 0 ? 'text-rose-600' : 'text-slate-800'}`}>
                        {formatCurrency(stats.personalSpent)}
                      </p>
                      <p className="text-xs text-slate-400">{budgetLimits.personal > 0 ? Math.round((stats.personalSpent / budgetLimits.personal) * 100) : 0}% đã dùng</p>
                    </div>
                  </div>
                  <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all duration-1000 ease-out ${stats.personalSpent > budgetLimits.personal && budgetLimits.personal > 0 ? 'bg-rose-500 animate-pulse' : 'bg-indigo-500'}`}
                      style={{ width: `${Math.min((stats.personalSpent / (budgetLimits.personal || 1)) * 100, 100)}%` }}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-end">
                    <div>
                      <p className="text-sm font-bold text-slate-800">Tiết kiệm (20%)</p>
                      <p className="text-xs text-slate-400">Hạn mức: {formatCurrency(budgetLimits.savings)}</p>
                    </div>
                    <div className="text-right">
                      <p className={`text-sm font-bold ${stats.savingsSpent > budgetLimits.savings && budgetLimits.savings > 0 ? 'text-rose-600' : 'text-slate-800'}`}>
                        {formatCurrency(stats.savingsSpent)}
                      </p>
                      <p className="text-xs text-slate-400">{budgetLimits.savings > 0 ? Math.round((stats.savingsSpent / budgetLimits.savings) * 100) : 0}% đã dùng</p>
                    </div>
                  </div>
                  <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all duration-1000 ease-out ${stats.savingsSpent > budgetLimits.savings && budgetLimits.savings > 0 ? 'bg-rose-500 animate-pulse' : 'bg-indigo-500'}`}
                      style={{ width: `${Math.min((stats.savingsSpent / (budgetLimits.savings || 1)) * 100, 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Combined Charts Section */}
        <div className="glass rounded-[32px] p-8 shadow-sm border border-white/50 relative z-0">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-[#1E293B]">Phân tích tài chính</h2>
          </div>
          
          <div className="flex flex-col sm:flex-row items-center justify-between mb-8 gap-4">
            <div className="flex flex-wrap items-center gap-3">
              {activeChart === 'BAR' && (
                <>
                  <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl">
                    <Calendar size={14} className="ml-2 text-slate-400" />
                    <select 
                      value={selectedYear}
                      onChange={(e) => setSelectedYear(Number(e.target.value))}
                      className="bg-transparent text-xs font-bold text-indigo-600 outline-none pr-2 py-1 cursor-pointer"
                    >
                      {years.map(y => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </select>
                  </div>

                  <div className="flex bg-slate-100 p-1 rounded-xl">
                    <button 
                      onClick={() => setChartMode('MONTH')}
                      className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${chartMode === 'MONTH' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500'}`}
                    >
                      Tháng
                    </button>
                    <button 
                      onClick={() => setChartMode('QUARTER')}
                      className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${chartMode === 'QUARTER' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500'}`}
                    >
                      Quý
                    </button>
                  </div>
                </>
              )}
            </div>

            <div className="flex bg-slate-100 p-1 rounded-xl">
              <button 
                onClick={() => setActiveChart('BAR')}
                className={`flex items-center gap-2 px-5 py-1.5 rounded-lg text-xs font-bold transition-all ${activeChart === 'BAR' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500'}`}
              >
                <BarChart3 size={14} />
                Dòng tiền
              </button>
              <button 
                onClick={() => setActiveChart('PIE')}
                className={`flex items-center gap-2 px-5 py-1.5 rounded-lg text-xs font-bold transition-all ${activeChart === 'PIE' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500'}`}
              >
                <PieIcon size={14} />
                Tỷ lệ
              </button>
            </div>
          </div>

          <div className="h-[400px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              {activeChart === 'BAR' ? (
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 600 }}
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 600 }}
                    tickFormatter={(val) => `${val / 1000000}M`}
                  />
                  <Tooltip 
                    cursor={{ fill: '#f8fafc' }}
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  />
                  <Legend verticalAlign="top" height={36} />
                  <Bar dataKey="thu" fill="#10b981" radius={[4, 4, 0, 0]} name="Thu nhập" />
                  <Bar dataKey="chi" fill="#f43f5e" radius={[4, 4, 0, 0]} name="Chi tiêu" />
                </BarChart>
              ) : (
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={80}
                    outerRadius={130}
                    paddingAngle={8}
                    dataKey="value"
                    labelLine={false}
                    label={renderCustomizedLabel}
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number) => formatCurrency(value)} />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" />
                </PieChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Transaction History - Long press to delete */}
        <div className="glass rounded-[32px] p-8 shadow-sm border border-white/50 relative z-0">
          <div className="flex items-center justify-between mb-8">
            <div className="space-y-1">
              <h2 className="text-xl font-bold text-[#1E293B]">Lịch sử giao dịch</h2>
              <p className="text-[10px] text-slate-400 font-medium md:hidden">Nhấn giữ 2 giây để hiển thị nút xóa</p>
            </div>
            <button 
              onClick={(e) => { e.stopPropagation(); setShowModal(true); }}
              className="flex items-center gap-2 text-rose-500 hover:text-rose-600 font-bold text-sm transition-colors"
            >
              <Trash2 size={16} />
              Xóa tất cả
            </button>
          </div>

          <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
            {transactions.length === 0 ? (
              <div className="text-center py-12 text-slate-400">
                <div className="bg-slate-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Wallet size={32} />
                </div>
                <p>Chưa có giao dịch nào được ghi lại.</p>
              </div>
            ) : (
              transactions.map((t) => (
                <div 
                  key={t.id} 
                  className="flex items-center justify-between p-4 rounded-[24px] hover:bg-white/60 transition-all border border-transparent hover:border-slate-100 cursor-default select-none relative overflow-hidden"
                  onMouseDown={() => handlePressStart(t.id)}
                  onMouseUp={handlePressEnd}
                  onMouseLeave={handlePressEnd}
                  onTouchStart={() => handlePressStart(t.id)}
                  onTouchEnd={handlePressEnd}
                  onContextMenu={(e) => e.preventDefault()}
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className={`p-3 rounded-2xl flex-shrink-0 ${t.type === TransactionType.INCOME ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                      {t.type === TransactionType.INCOME ? <TrendingUp size={20} /> : <TrendingDown size={20} />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-slate-800 truncate">{t.description}</p>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-slate-400">{new Date(t.date).toLocaleDateString('vi-VN')}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 font-bold uppercase truncate max-w-[150px]">
                          {ALL_CATEGORIES.find(c => c.id === t.category)?.label || t.category}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2 ml-4 flex-shrink-0">
                    <span className={`font-bold whitespace-nowrap transition-transform duration-300 ${activeDeleteId === t.id ? '-translate-x-10 opacity-0' : 'translate-x-0 opacity-100'}`}>
                      {t.type === TransactionType.INCOME ? '+' : '-'}{formatCurrency(t.amount)}
                    </span>
                    
                    {/* Nút xóa được kích hoạt bởi nhấn giữ */}
                    <button 
                      onClick={(e) => { e.stopPropagation(); deleteTransaction(t.id); }}
                      className={`absolute right-4 p-3 bg-rose-600 text-white rounded-2xl shadow-lg shadow-rose-200 transition-all duration-300 transform ${activeDeleteId === t.id ? 'translate-x-0 opacity-100 scale-100' : 'translate-x-12 opacity-0 scale-50 pointer-events-none'}`}
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </main>

      {/* Confirmation Modal */}
      {showModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-300" onClick={(e) => e.stopPropagation()}>
          <div className="glass max-w-sm w-full rounded-[32px] p-8 shadow-2xl border border-white/60 animate-in zoom-in-95 duration-300">
            <div className="bg-rose-50 text-rose-600 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
              <AlertCircle size={32} />
            </div>
            <h3 className="text-xl font-bold text-center mb-2 text-[#1E293B]">Xác nhận xóa?</h3>
            <p className="text-slate-500 text-center mb-8">Hành động này sẽ xóa toàn bộ lịch sử giao dịch và không thể hoàn tác.</p>
            <div className="flex gap-4">
              <button 
                onClick={() => setShowModal(false)}
                className="flex-1 py-3 px-4 rounded-2xl bg-slate-100 text-slate-600 font-bold hover:bg-slate-200 transition-all"
              >
                Hủy
              </button>
              <button 
                onClick={clearAllData}
                className="flex-1 py-3 px-4 rounded-2xl bg-rose-600 text-white font-bold hover:bg-rose-700 shadow-lg shadow-rose-200 transition-all"
              >
                Xóa hết
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
