import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { safeStorage } from '../lib/safeStorage';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Calendar, 
  AlertTriangle, 
  Sparkles, 
  RefreshCcw, 
  TrendingUp as ProfitIcon,
  HelpCircle,
  Package,
  Layers,
  FileSpreadsheet,
  ArrowRight,
  ChevronRight,
  ShieldCheck,
  CheckCircle,
  Clock
} from 'lucide-react';

interface AIAnalyticsSectionProps {
  products: any[];
  transactions: any[];
  usdRate: number;
}

export const AIAnalyticsSection: React.FC<AIAnalyticsSectionProps> = ({ products, transactions, usdRate }) => {
  const [loading, setLoading] = useState<boolean>(false);
  const [aiReport, setAiReport] = useState<string | null>(null);
  const [modelUsed, setModelUsed] = useState<string | null>(null);
  const [generatedAt, setGeneratedAt] = useState<string | null>(null);

  // Load cached report from localStorage on mount
  useEffect(() => {
    const cachedReport = safeStorage.getItem('ai_financial_report');
    const cachedModel = safeStorage.getItem('ai_financial_model');
    const cachedTime = safeStorage.getItem('ai_financial_time');
    
    if (cachedReport) {
      setAiReport(cachedReport);
    }
    if (cachedModel) {
      setModelUsed(cachedModel);
    }
    if (cachedTime) {
      setGeneratedAt(cachedTime);
    }
  }, []);

  // Compute highly accurate financial metrics reactively
  const stats = useMemo(() => {
    // 1. Solve Product Cost Price (Tannarx) based on historic 'kirim' transactions
    const costPrices: Record<string, number> = {};
    products.forEach(p => {
      const kirims = transactions.filter(t => t.productId === p.id && t.type === 'kirim');
      if (kirims.length > 0) {
        const totalUnitCost = kirims.reduce((sum, k) => sum + (k.price || 0), 0);
        costPrices[p.id] = totalUnitCost / kirims.length;
      } else {
        // Fallback: assume the cost is 70% of the current selling price
        costPrices[p.id] = (p.price || 0) * 0.7;
      }
    });

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    let todayKirim = 0;
    let todayChiqim = 0;
    let todayProfit = 0;

    let monthKirim = 0;
    let monthChiqim = 0;
    let monthProfit = 0;

    const soldProductIds = new Set<string>();

    transactions.forEach(t => {
      const tDate = t.createdAt?.seconds ? new Date(t.createdAt.seconds * 1000) : new Date(t.createdAt);
      if (isNaN(tDate.getTime())) return;

      const isToday = tDate >= startOfToday;
      const isThisMonth = tDate >= startOfThisMonth;

      if (t.type === 'chiqim') {
        soldProductIds.add(t.productId);
      }

      if (t.type === 'kirim') {
        if (isToday) todayKirim += t.totalAmount || 0;
        if (isThisMonth) monthKirim += t.totalAmount || 0;
      } else if (t.type === 'chiqim') {
        const costPrice = costPrices[t.productId] || 0;
        const txCost = costPrice * (t.quantity || 0);
        const txProfit = (t.totalAmount || 0) - txCost;

        if (isToday) {
          todayChiqim += t.totalAmount || 0;
          todayProfit += txProfit;
        }
        if (isThisMonth) {
          monthChiqim += t.totalAmount || 0;
          monthProfit += txProfit;
        }
      }
    });

    // Filter active items with low stock level compared to limits
    const lowStockCount = products.filter(p => p.status !== 'deleted' && p.quantity < (p.minLimit ?? 10)).length;

    // Filter dead stock items (excess stock but no sales registered ever)
    const deadStockCount = products.filter(p => 
      p.status !== 'deleted' && 
      p.quantity > 5 && 
      !soldProductIds.has(p.id)
    ).length;

    // Total inventory value at cost price
    const totalInventoryValue = products.reduce((sum, p) => {
      if (p.status !== 'deleted') {
        const costPrice = costPrices[p.id] || (p.price || 0) * 0.7;
        return sum + (p.quantity * costPrice);
      }
      return sum;
    }, 0);

    return {
      count: products.filter(p => p.status !== 'deleted').length,
      sum: totalInventoryValue,
      todayKirim,
      todayChiqim,
      todayProfit,
      monthKirim,
      monthChiqim,
      monthProfit,
      lowStockCount,
      deadStockCount
    };
  }, [products, transactions]);

  // Request AI financial analysis from server
  const fetchAIAnalysis = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/gemini/analytics', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          products,
          transactions,
          usdRate,
          stats
        })
      });

      if (!res.ok) throw new Error("Tahlilni olishda xatolik yuz berdi");
      const data = await res.json();
      
      if (data.analysis) {
        setAiReport(data.analysis);
        setModelUsed(data.modelUsed || "NVIDIA Nemotron-3");
        const formattedTime = new Date().toLocaleString('uz-UZ', {
          month: 'long',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        });
        setGeneratedAt(formattedTime);

        // Cache the result
        safeStorage.setItem('ai_financial_report', data.analysis);
        safeStorage.setItem('ai_financial_model', data.modelUsed || "NVIDIA Nemotron-3");
        safeStorage.setItem('ai_financial_time', formattedTime);
      }
    } catch (err) {
      console.error(err);
      alert("AI tahlil hisobotini yuklashda xatolik yuz berdi. Iltimos keyinroq qayta urining.");
    } finally {
      setLoading(false);
    }
  };

  // Safe margin calculations to avoid NaN or division by zero
  const todayProfitMargin = stats.todayChiqim > 0 ? (stats.todayProfit / stats.todayChiqim) * 100 : 0;
  const monthProfitMargin = stats.monthChiqim > 0 ? (stats.monthProfit / stats.monthChiqim) * 100 : 0;

  // Custom parser to translate markdown paragraphs into styled JSX elements
  const renderFormattedReport = (reportText: string) => {
    if (!reportText) return null;
    
    const lines = reportText.split('\n');
    return lines.map((line, idx) => {
      const trimmed = line.trim();
      if (!trimmed) return <div key={idx} className="h-2.5" />;

      // Main Heading (###)
      if (trimmed.startsWith('###')) {
        return (
          <h4 key={idx} className="text-base font-black text-indigo-950 dark:text-white mt-6 mb-3 tracking-tight border-b border-indigo-50 dark:border-indigo-950 pb-1.5 flex items-center gap-2">
            <span className="w-1.5 h-4 bg-indigo-500 rounded" />
            {trimmed.replace(/^###\s*/, '')}
          </h4>
        );
      }
      
      // Secondary Heading (## or #)
      if (trimmed.startsWith('##') || trimmed.startsWith('#')) {
        return (
          <h3 key={idx} className="text-lg font-black text-indigo-950 dark:text-white mt-8 mb-4 tracking-tight flex items-center gap-2.5">
            <span className="w-2.5 h-5 bg-emerald-500 rounded" />
            {trimmed.replace(/^##?\s*/, '')}
          </h3>
        );
      }

      // Bold text highlighting
      if (trimmed.startsWith('**') && trimmed.endsWith('**')) {
        return (
          <p key={idx} className="text-sm font-black text-indigo-950 dark:text-indigo-400 mt-4 tracking-tight">
            {trimmed.replace(/\*\*/g, '')}
          </p>
        );
      }

      // Bullet items
      if (trimmed.startsWith('-') || trimmed.startsWith('*')) {
        const itemContent = trimmed.replace(/^[-*]\s*/, '');
        // Highlight inline bold phrases in list items
        const parts = itemContent.split('**');
        return (
          <div key={idx} className="flex items-start gap-2.5 pl-2 my-2.5">
            <ChevronRight size={14} className="text-indigo-500 mt-1 shrink-0" />
            <span className="text-xs text-gray-700 dark:text-slate-300 leading-relaxed font-semibold">
              {parts.map((part, pIdx) => (
                pIdx % 2 === 1 ? <strong key={pIdx} className="font-extrabold text-slate-900 dark:text-white">{part}</strong> : part
              ))}
            </span>
          </div>
        );
      }

      // Paragraph block
      const parts = trimmed.split('**');
      return (
        <p key={idx} className="text-xs text-gray-600 dark:text-slate-400 leading-relaxed font-semibold mb-3">
          {parts.map((part, pIdx) => (
            pIdx % 2 === 1 ? <strong key={pIdx} className="font-extrabold text-slate-900 dark:text-white">{part}</strong> : part
          ))}
        </p>
      );
    });
  };

  return (
    <div className="space-y-8">
      {/* Financial P&L Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Today's P&L Report Card */}
        <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 p-8 rounded-[2.5rem] shadow-sm flex flex-col justify-between hover:translate-y-[-4px] transition-all relative overflow-hidden">
          <div className="absolute right-[-10px] top-[-10px] text-gray-50 dark:text-slate-800 font-bold font-mono text-[90px] leading-none opacity-40 select-none">1</div>
          <div className="z-10">
            <div className="flex items-center justify-between mb-4">
              <span className="text-[10px] font-black tracking-widest text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/20 px-3.5 py-1.5 rounded-full uppercase">Bugun</span>
              <span className="text-[10px] font-bold text-gray-400 font-mono flex items-center gap-1">
                <Clock size={11} /> {new Date().toLocaleDateString('uz-UZ')}
              </span>
            </div>
            
            <h3 className="text-base font-black text-slate-800 dark:text-white tracking-tight mb-6">Bugungi Foyda & Zarar</h3>
            
            <div className="space-y-4">
              <div className="flex justify-between items-center pb-2.5 border-b border-gray-50 dark:border-slate-850">
                <span className="text-xs font-bold text-gray-450">Tushum (Chiqim):</span>
                <span className="text-sm font-black text-slate-900 dark:text-white font-mono">{stats.todayChiqim.toLocaleString()} so'm</span>
              </div>
              <div className="flex justify-between items-center pb-2.5 border-b border-gray-50 dark:border-slate-850">
                <span className="text-xs font-bold text-gray-450">Xaridlar (Kirim):</span>
                <span className="text-sm font-bold text-gray-500 font-mono">{stats.todayKirim.toLocaleString()} so'm</span>
              </div>
              <div className="flex justify-between items-center pt-1">
                <span className="text-xs font-black text-indigo-950 dark:text-slate-300">Sof Foyda:</span>
                <div className="text-right">
                  <span className={`text-base font-black font-mono ${stats.todayProfit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600'}`}>
                    {stats.todayProfit >= 0 ? '+' : ''}{stats.todayProfit.toLocaleString()} so'm
                  </span>
                  {stats.todayChiqim > 0 && (
                    <span className="block text-[9px] font-extrabold text-emerald-500 font-mono mt-0.5">
                      Rentabellik: {todayProfitMargin.toFixed(1)}%
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* This Month's P&L Report Card */}
        <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 p-8 rounded-[2.5rem] shadow-sm flex flex-col justify-between hover:translate-y-[-4px] transition-all relative overflow-hidden">
          <div className="absolute right-[-10px] top-[-10px] text-gray-50 dark:text-slate-800 font-bold font-mono text-[90px] leading-none opacity-40 select-none">30</div>
          <div className="z-10">
            <div className="flex items-center justify-between mb-4">
              <span className="text-[10px] font-black tracking-widest text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/20 px-3.5 py-1.5 rounded-full uppercase">Shu Oy</span>
              <span className="text-[10px] font-bold text-gray-400 font-mono uppercase tracking-wider">
                {new Date().toLocaleString('uz-UZ', { month: 'long' })}
              </span>
            </div>
            
            <h3 className="text-base font-black text-slate-800 dark:text-white tracking-tight mb-6">Oylik Foyda & Zarar</h3>
            
            <div className="space-y-4">
              <div className="flex justify-between items-center pb-2.5 border-b border-gray-50 dark:border-slate-850">
                <span className="text-xs font-bold text-gray-450">Tushum (Chiqim):</span>
                <span className="text-sm font-black text-slate-900 dark:text-white font-mono">{stats.monthChiqim.toLocaleString()} so'm</span>
              </div>
              <div className="flex justify-between items-center pb-2.5 border-b border-gray-50 dark:border-slate-850">
                <span className="text-xs font-bold text-gray-450">Xaridlar (Kirim):</span>
                <span className="text-sm font-bold text-gray-500 font-mono">{stats.monthKirim.toLocaleString()} so'm</span>
              </div>
              <div className="flex justify-between items-center pt-1">
                <span className="text-xs font-black text-indigo-950 dark:text-slate-300">Sof Foyda:</span>
                <div className="text-right">
                  <span className={`text-base font-black font-mono ${stats.monthProfit >= 0 ? 'text-indigo-600 dark:text-indigo-400' : 'text-rose-600'}`}>
                    {stats.monthProfit >= 0 ? '+' : ''}{stats.monthProfit.toLocaleString()} so'm
                  </span>
                  {stats.monthChiqim > 0 && (
                    <span className="block text-[9px] font-extrabold text-indigo-500 font-mono mt-0.5">
                      Rentabellik: {monthProfitMargin.toFixed(1)}%
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Inventory Risk & Dead Stock Analytics Card */}
        <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 p-8 rounded-[2.5rem] shadow-sm flex flex-col justify-between hover:translate-y-[-4px] transition-all relative overflow-hidden">
          <div className="absolute right-[-10px] top-[-10px] text-gray-50 dark:text-slate-800 font-bold font-mono text-[90px] leading-none opacity-40 select-none">!</div>
          <div className="z-10">
            <div className="flex items-center justify-between mb-4">
              <span className="text-[10px] font-black tracking-widest text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/20 px-3.5 py-1.5 rounded-full uppercase">Zaxira tahlili</span>
              <span className="text-[10px] font-black text-rose-500 bg-rose-50 dark:bg-rose-950/20 px-2 py-0.5 rounded-lg flex items-center gap-1 font-mono">
                {stats.lowStockCount + stats.deadStockCount} ta xavf
              </span>
            </div>
            
            <h3 className="text-base font-black text-slate-800 dark:text-white tracking-tight mb-6">Zaxira Xatarlari</h3>
            
            <div className="space-y-4">
              <div className="flex justify-between items-center pb-2.5 border-b border-gray-50 dark:border-slate-850">
                <span className="text-xs font-bold text-gray-450 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-rose-500" />
                  Zaxirasi kam (Re-order):
                </span>
                <span className="text-sm font-black text-rose-600 font-mono">{stats.lowStockCount} ta tovar</span>
              </div>
              <div className="flex justify-between items-center pb-2.5 border-b border-gray-50 dark:border-slate-850">
                <span className="text-xs font-bold text-gray-450 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  Muzlagan tovarlar (Dead Stock):
                </span>
                <span className="text-sm font-black text-amber-600 font-mono">{stats.deadStockCount} ta tovar</span>
              </div>
              <div className="flex justify-between items-center pt-1">
                <span className="text-xs font-black text-indigo-950 dark:text-slate-300">Zaxira aylanmasi bahosi:</span>
                <span className="text-xs font-extrabold text-emerald-600 font-mono uppercase bg-emerald-50 dark:bg-emerald-950/20 px-2 py-1 rounded-lg">
                  Yaxshi (Active)
                </span>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* AI Diagnostika & Professional Report Section */}
      <div className="bg-gradient-to-br from-indigo-950 to-indigo-900 text-white rounded-[2.5rem] p-8 md:p-10 shadow-xl relative overflow-hidden">
        {/* Abstract background graphics */}
        <div className="absolute right-[-20px] bottom-[-20px] opacity-[0.03] text-[200px] font-black select-none pointer-events-none font-sans">AI</div>
        
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8 pb-6 border-b border-white/10">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-emerald-400 text-indigo-950 rounded-2xl shadow-lg shadow-emerald-400/20">
                <Sparkles size={24} className="stroke-[2.5]" />
              </div>
              <div>
                <h3 className="text-xl md:text-2xl font-black tracking-tight flex items-center gap-2">
                  AI Analitika & Moliyaviy Diagnostika
                  <span className="bg-emerald-400/20 text-emerald-300 text-[8.5px] font-black uppercase px-2.5 py-0.5 rounded-full tracking-wider">NVIDIA Nemotron</span>
                </h3>
                <p className="text-xs font-bold text-indigo-200/90 mt-0.5">
                  NVIDIA va Gemini sun'iy intellekti barcha savdo/xaridlarni tahlil qilib, rentabellik hamda xatarlarni aniqlaydi.
                </p>
              </div>
            </div>
          </div>

          <button
            onClick={fetchAIAnalysis}
            disabled={loading}
            className="px-6 py-4 bg-emerald-400 hover:bg-white disabled:opacity-60 text-indigo-950 font-black text-xs uppercase tracking-widest rounded-2xl transition-all duration-200 shadow-lg hover:shadow-xl hover:-translate-y-0.5 active:scale-95 flex items-center justify-center gap-2.5 cursor-pointer shrink-0"
          >
            <RefreshCcw size={14} className={loading ? "animate-spin stroke-[2.5]" : "stroke-[2.5]"} />
            {loading ? "Hisobot Tayyorlanmoqda..." : "AI Tahlilini Yangilash"}
          </button>
        </div>

        {/* Content Box */}
        <div className="mt-8">
          <AnimatePresence mode="wait">
            {loading ? (
              <motion.div 
                key="loading"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="py-12 flex flex-col items-center justify-center text-center space-y-4"
              >
                <div className="relative w-12 h-12 flex items-center justify-center">
                  <div className="absolute inset-0 border-4 border-emerald-400/20 rounded-full animate-ping" />
                  <div className="w-8 h-8 border-4 border-emerald-400 border-t-transparent rounded-full animate-spin" />
                </div>
                <div>
                  <p className="text-sm font-black tracking-wide text-white uppercase">Ombor moliyaviy ma'lumotlari tahlil qilinmoqda...</p>
                  <p className="text-xs text-indigo-200 font-bold mt-1">NVIDIA Nemotron-3 Ultra bepul API orqali bog'lanmoqda</p>
                </div>
              </motion.div>
            ) : aiReport ? (
              <motion.div
                key="report"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-6"
              >
                {/* Clean, high contrast sheet-like visual design container */}
                <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-3xl p-6 md:p-8 text-slate-800 dark:text-slate-100 shadow-inner">
                  {renderFormattedReport(aiReport)}
                </div>

                {/* Footnote stating model and date */}
                <div className="flex flex-wrap items-center justify-between gap-4 text-[10px] font-bold text-indigo-200 bg-white/5 border border-white/5 px-5 py-3.5 rounded-2xl">
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck size={14} className="text-emerald-400" />
                    <span>Ishlatilgan AI Modeli: <strong>{modelUsed}</strong></span>
                  </div>
                  <div className="flex items-center gap-1.5 font-mono">
                    <Clock size={14} className="text-emerald-400" />
                    <span>Yangilangan vaqt: <strong>{generatedAt}</strong></span>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="py-10 text-center text-indigo-200 space-y-4 max-w-xl mx-auto"
              >
                <div className="w-14 h-14 bg-white/5 border border-white/5 rounded-full flex items-center justify-center mx-auto text-emerald-400">
                  <Sparkles size={24} />
                </div>
                <div>
                  <h4 className="text-base font-black text-white">Ilk AI tahlilini yaratishga tayyor</h4>
                  <p className="text-xs text-indigo-250 font-bold mt-1 leading-relaxed">
                    Sotuvlar rentabelligi, muzlab qolgan aylanma mablag'lar tahlili va amaliy biznes tavsiyalarini hisoblash uchun "AI Tahlilini Yangilash" tugmasini bosing.
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

      </div>
    </div>
  );
};
