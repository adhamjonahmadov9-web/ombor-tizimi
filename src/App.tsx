import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip as ChartTooltip, 
  Legend,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { 
  BarChart3, 
  Package, 
  ShoppingCart, 
  Shirt, 
  Wrench, 
  Plus, 
  Trash2, 
  Search, 
  ChevronRight,
  AlertTriangle,
  RotateCcw,
  Box,
  Settings,
  Scissors,
  LogIn,
  LogOut,
  ArrowUpRight,
  ArrowDownLeft,
  Loader2,
  History,
  Receipt,
  Printer,
  ArrowUp,
  ArrowDown,
  Tag,
  Menu,
  X,
  Camera,
  QrCode,
  Barcode,
  Download,
  AlertCircle,
  ExternalLink,
  Sparkles,
  Coins,
  Award,
  TrendingUp,
  RefreshCw,
  Check,
  Database,
  Calendar,
  Bell,
  BellOff,
  ArrowUpDown,
  Filter,
  Sun,
  Moon,
  FileDown,
  PieChart as PieIcon,
  Lock,
  ShieldCheck,
  ShieldAlert
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { signInWithPopup, GoogleAuthProvider, onAuthStateChanged, signOut, User } from 'firebase/auth';
import { auth } from './lib/firebase';
import { safeStorage } from './lib/safeStorage';
import { subscribeToProducts, addProduct, updateProductStatus, updateProductQuantity, subscribeToTransactions, recordSaleOrStock, deleteProductPermanently, deleteTransaction, clearAllTransactions, bindBarcodeToProduct, subscribeToUserSettings, updateUsdRateInDb, updateProductMinLimit, updateProductImage, updateProductPrice, updateUserRoleInDb, updateNotificationSettingsInDb } from './lib/inventoryService';
import { AIAssistantWidget } from './components/AIAssistantWidget';
import { BarcodeScannerModal } from './components/BarcodeScannerModal';
import { HardwareScannerOverlay } from './components/HardwareScannerOverlay';
import { ReceiptModal } from './components/ReceiptModal';
import { AIAnalyticsSection } from './components/AIAnalyticsSection';
import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';

// --- Types ---
type Category = 'clothing' | 'market' | 'accessories' | 'furniture' | 'fabric';
type Status = 'active' | 'deleted';

interface Product {
  id: string;
  name: string;
  category: Category;
  subcategory?: string;
  quantity: number;
  unit: string;
  price?: number;
  status: Status;
  createdAt: any;
  updatedAt: any;
  barcode?: string;
  color?: string;
  minLimit?: number;
  imageUrl?: string;
}

// --- Constants ---
const CATEGORIES = [
  { id: 'clothing', name: 'Kiyim-kechak', icon: Shirt, color: '#3b82f6' },
  { id: 'market', name: 'Market', icon: ShoppingCart, color: '#10b981' },
  { id: 'accessories', name: 'Aksessuarlar', icon: Box, color: '#f59e0b' },
  { id: 'furniture', name: 'Furnituralar', icon: Wrench, color: '#8b5cf6' },
  { id: 'fabric', name: 'Matolar', icon: Scissors, color: '#ec4899' },
];

const SUB_CATEGORIES: Record<string, string[]> = {
  clothing: ["shim", "ko'ynak", "kurtka", "plash", "boshqa"],
  market: ["oziq-ovqat", "ichimlik", "shirinlik", "xo'jalik"],
  accessories: ["belbog'", "sumka", "soat", "boshqa"],
  furniture: ['furnitura', 'panel', 'tutqich', 'matolar', 'atlas', 'adras', 'shoyi', 'paxta', 'boshqa'],
  fabric: ['atlas', 'adras', 'shoyi', 'paxta']
};

// --- Components ---

function AuthErrorModal({ isOpen, close, title, message, suggestion, onRetry }: {
  isOpen: boolean;
  close: () => void;
  title: string;
  message: string;
  suggestion: React.ReactNode;
  onRetry: () => void;
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[300] flex items-center justify-center p-4">
      <motion.div 
        initial={{ scale: 0.95, opacity: 0 }} 
        animate={{ scale: 1, opacity: 1 }} 
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-white border border-gray-150 rounded-[2.5rem] max-w-md w-full p-8 shadow-3xl text-center space-y-6 overflow-hidden relative"
      >
        <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-red-500 to-amber-500" />
        
        <div className="w-16 h-16 bg-red-500/10 text-red-600 rounded-full flex items-center justify-center mx-auto border border-red-200">
          <AlertCircle size={32} />
        </div>

        <div className="space-y-2">
          <h2 className="text-xl font-black tracking-tight text-slate-900">{title}</h2>
          <p className="text-xs font-semibold text-slate-500 font-mono bg-slate-50 p-3.5 rounded-2xl break-all">
            {message}
          </p>
        </div>

        <div className="p-5 bg-gradient-to-b from-amber-50/50 to-amber-50 border border-amber-100/60 rounded-3xl text-left">
          <span className="text-[10px] font-black uppercase text-amber-700 tracking-wider flex items-center gap-1.5 mb-1.5">
            <Sparkles size={12} /> Maslahat / Yechim
          </span>
          <div className="text-xs text-amber-900/90 font-medium leading-relaxed">
            {suggestion}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <button 
            type="button" 
            onClick={close} 
            className="flex-1 py-4 font-black text-gray-400 hover:text-black transition-colors uppercase tracking-widest text-xs outline-none"
          >
            Yopish
          </button>
          
          <button 
            type="button" 
            onClick={onRetry} 
            className="flex-1 py-4 bg-black text-white rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl active:scale-95 hover:scale-102 transition-all cursor-pointer outline-none"
          >
            Qayta urinish
          </button>
        </div>

        <div className="pt-2 border-t border-slate-100 flex flex-col items-center">
          <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-2">Tizim Iframe yoki Sandboxda ishlasa:</p>
          <a
            href={window.location.href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-50 hover:bg-blue-100 border border-blue-150 rounded-xl text-blue-600 text-xs font-black uppercase tracking-wider transition-all"
          >
            Yangi tabda ochish <ExternalLink size={12} />
          </a>
        </div>
      </motion.div>
    </div>
  );
}

function Header({ 
  title, 
  onAdd, 
  user, 
  onToggleMenu, 
  onLogin,
  darkMode,
  onToggleDarkMode,
  isScannerConnected,
  onToggleScanner,
  onScanClick
}: { 
  title: string; 
  onAdd: () => void; 
  user: User | null; 
  onToggleMenu: () => void; 
  onLogin: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  isScannerConnected?: boolean;
  onToggleScanner?: () => void;
  onScanClick?: () => void;
}) {
  return (
    <header className="flex flex-col sm:flex-row sm:items-center justify-between p-6 bg-white dark:bg-slate-900 border-b border-gray-100 dark:border-slate-800 sticky top-0 z-20 gap-4 transition-all">
      <div className="flex items-center gap-3">
        {/* Mobile menu trigger */}
        <button className="p-2 border border-gray-150 dark:border-slate-800 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800 text-black dark:text-white transition-colors cursor-pointer md:hidden" onClick={onToggleMenu}>
          <Menu size={20} />
        </button>
        <div>
          <h1 className="text-xl md:text-2xl font-black tracking-tight text-slate-900 dark:text-white">{title}</h1>
          <p className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase tracking-widest">Universal Ombor Sistemi</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 md:gap-3">
        {/* Mobile Camera Scan Button */}
        {onScanClick && (
          <button 
            onClick={onScanClick} 
            className="p-2.5 bg-sky-50 dark:bg-sky-950/40 border border-sky-100 dark:border-sky-900 text-sky-600 dark:text-sky-400 hover:bg-sky-100 dark:hover:bg-sky-950/60 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shadow-sm text-xs font-bold"
            title="Kamera orqali QR-kod yoki shtrix-kodni skanerlash"
          >
            <QrCode size={17} />
            <span className="hidden xs:inline">Kamera Skan</span>
          </button>
        )}

        {/* Hardware Market Scanner Connected Status */}
        {onToggleScanner && (
          <button 
            onClick={onToggleScanner} 
            className={`p-2.5 border rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shadow-sm text-xs font-bold ${isScannerConnected ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-100 dark:border-emerald-900/60 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100/50 dark:hover:bg-emerald-950/50' : 'bg-rose-50 dark:bg-rose-950/30 border-rose-100 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-100/50 dark:hover:bg-rose-950/50'}`} 
            title={isScannerConnected ? "Shtrixkod Skaneri ulangan (O'chirish uchun bosing)" : "Shtrixkod Skaneri uzilgan (Ulash uchun bosing)"}
          >
            <Barcode size={17} className={isScannerConnected ? "animate-pulse" : ""} />
            <span className="hidden xs:inline">{isScannerConnected ? "Skaner: ON" : "Skaner: OFF"}</span>
          </button>
        )}

        {/* Floating Dark Mode Toggle Switch */}
        <button 
          onClick={onToggleDarkMode} 
          className="p-2.5 bg-gray-50 dark:bg-slate-800 hover:bg-gray-100 dark:hover:bg-slate-700 text-slate-700 dark:text-gray-200 rounded-xl border border-gray-150 dark:border-slate-750 transition-all cursor-pointer flex items-center justify-center shadow-sm"
          title={darkMode ? "Kunduzgi rejim (Light Mode)" : "Tungi rejim (Dark Mode)"}
        >
          {darkMode ? <Sun size={17} className="text-amber-500 animate-pulse animate-spin-slow" /> : <Moon size={17} className="text-indigo-600 dark:text-indigo-400 animate-bounce-slow" />}
        </button>

        {!user ? (
          <button onClick={onLogin} className="flex items-center gap-2 px-4 md:px-5 py-2.5 bg-blue-600 text-white rounded-2xl font-bold text-xs md:text-sm shadow-xl shadow-blue-100 dark:shadow-none hover:bg-blue-700 transition-all cursor-pointer">
            <LogIn size={18} /> Kirish
          </button>
        ) : (
          <button onClick={onAdd} className="flex items-center gap-2 px-4 md:px-5 py-2.5 bg-black dark:bg-indigo-650 text-white dark:text-indigo-100 rounded-2xl font-bold text-xs md:text-sm shadow-xl shadow-gray-200 dark:shadow-none hover:scale-105 transition-all cursor-pointer">
            <Plus size={18} /> Qo'shish
          </button>
        )}
      </div>
    </header>
  );
}

function Sidebar({ active, set, user, mobileOpen, onMobileClose, onInstall, showInstall, userRole, onToggleRole }: any) {
  const [isHovered, setIsHovered] = useState(false);
  const menu = [
    { id: 'dashboard', label: 'Bosh Sahifa', icon: BarChart3 },
    { id: 'clothing', label: 'Kiyim-kechak', icon: Shirt },
    { id: 'market', label: 'Market', icon: ShoppingCart },
    { id: 'accessories', label: 'Aksessuarlar', icon: Box },
    { id: 'furniture', label: 'Furnituralar', icon: Wrench },
    { id: 'fabric', label: 'Matolar', icon: Scissors },
    { id: 'archive', label: 'Arxiv / Tarix', icon: History },
    { id: 'trash', label: 'Savat', icon: Trash2 },
  ];

  const content = (
      <div className="flex flex-col h-full bg-white dark:bg-slate-900 justify-between overflow-hidden transition-colors duration-200">
        <div className="p-6">
          <div className="flex items-center justify-between gap-2 mb-10">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-black dark:bg-indigo-600 text-white rounded-[1.25rem] flex items-center justify-center font-black text-2xl shadow-2xl flex-shrink-0">U</div>
              <motion.div 
                initial={false}
                animate={{ 
                  opacity: (isHovered || mobileOpen) ? 1 : 0, 
                  width: (isHovered || mobileOpen) ? 140 : 0,
                  marginLeft: (isHovered || mobileOpen) ? 16 : 0,
                }}
                transition={{ duration: 0.15, ease: "easeOut" }}
                className="flex flex-col whitespace-nowrap overflow-hidden pointer-events-none"
              >
                <span className="font-black text-base leading-none tracking-tighter text-black dark:text-white">UNIVERSAL</span>
                <span className="text-[9px] font-bold text-gray-500 dark:text-slate-400 uppercase tracking-widest mt-0.5">Sys Warehouse</span>
              </motion.div>
            </div>
            {mobileOpen && (
              <button className="p-2 bg-gray-50 dark:bg-slate-800 text-gray-400 dark:text-slate-350 hover:text-black dark:hover:text-white hover:bg-gray-100 dark:hover:bg-slate-700 rounded-full md:hidden cursor-pointer" onClick={onMobileClose}>
                <X size={20} />
              </button>
            )}
          </div>

          <nav className="space-y-2">
            {menu.map(item => (
              <button 
                key={item.id} 
                onClick={() => { set(item.id); if (onMobileClose) onMobileClose(); }}
                className={`w-full flex items-center px-4 py-3.5 rounded-2xl transition-all duration-200 relative group cursor-pointer ${active === item.id ? 'bg-black dark:bg-indigo-600 text-white shadow-xl' : 'text-slate-600 dark:text-slate-400 hover:text-black dark:hover:text-white hover:bg-gray-50 dark:hover:bg-slate-800 font-bold text-sm'}`}
              >
                <div className="flex-shrink-0">
                  <item.icon size={22} className={active === item.id ? 'text-blue-400 dark:text-indigo-300' : ''} />
                </div>
                <motion.span 
                  initial={false}
                  animate={{ 
                    opacity: (isHovered || mobileOpen) ? 1 : 0, 
                    width: (isHovered || mobileOpen) ? 150 : 0,
                    marginLeft: (isHovered || mobileOpen) ? 16 : 0,
                  }}
                  transition={{ duration: 0.15, ease: "easeOut" }}
                  className="whitespace-nowrap overflow-hidden font-bold text-sm text-left"
                >
                  {item.label}
                </motion.span>
                {!(isHovered || mobileOpen) && active === item.id && (
                  <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1.5 h-6 bg-blue-500 dark:bg-indigo-400 rounded-l-full" />
                )}
              </button>
            ))}
          </nav>
        </div>

        <div className="flex flex-col">
          {showInstall && (
            <div className="px-6 pb-4">
              <button
                type="button"
                onClick={onInstall}
                className="w-full flex items-center justify-center gap-2.5 px-4 py-3.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white rounded-2xl font-black text-xs uppercase tracking-wider shadow-xl active:scale-95 transition-all outline-none cursor-pointer group"
              >
                <Download size={15} className="group-hover:translate-y-0.5 transition-transform" />
                <motion.span
                  initial={false}
                  animate={{ 
                    opacity: (isHovered || mobileOpen) ? 1 : 0, 
                    width: (isHovered || mobileOpen) ? 'auto' : 0,
                  }}
                  transition={{ duration: 0.15, ease: "easeOut" }}
                  className="whitespace-nowrap overflow-hidden"
                >
                  Ilovani O'rnatish
                </motion.span>
               </button>
            </div>
          )}

          <div className="p-6 border-t border-gray-100 dark:border-slate-800 flex items-center overflow-hidden">
             {user ? (
                <div className="flex items-center w-full">
                   <img src={user.photoURL} className="w-10 h-10 rounded-xl border-2 border-white dark:border-slate-800 shadow-md flex-shrink-0" alt="" />
                   <motion.div 
                     initial={false}
                     animate={{ 
                       opacity: (isHovered || mobileOpen) ? 1 : 0, 
                       width: (isHovered || mobileOpen) ? 150 : 0,
                       marginLeft: (isHovered || mobileOpen) ? 12 : 0,
                     }}
                     transition={{ duration: 0.2, ease: "easeInOut" }}
                     className="overflow-hidden whitespace-nowrap flex flex-col gap-0.5"
                   >
                     <p className="text-xs font-black truncate text-black dark:text-white leading-tight">{user.displayName}</p>
                     <button 
                       type="button"
                       onClick={onToggleRole}
                       className={`text-[8.5px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md text-left flex items-center gap-1 w-fit cursor-pointer transition-all border ${
                         userRole === 'admin' 
                           ? 'bg-indigo-50 border-indigo-100 text-indigo-600 dark:bg-indigo-950/40 dark:border-indigo-900/40 dark:text-indigo-400' 
                           : 'bg-gray-50 border-gray-100 text-gray-500 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-400'
                       }`}
                       title="Ruxsatni o'zgartirish (Boshqaruvchi <-> Sotuvchi)"
                     >
                       {userRole === 'admin' ? <ShieldCheck size={10} className="stroke-[2.5]" /> : <Lock size={10} />}
                       {userRole === 'admin' ? 'Boshqaruvchi' : 'Sotuvchi'}
                     </button>
                     <button onClick={() => { signOut(auth); if (onMobileClose) onMobileClose(); }} className="text-[10px] text-red-500 font-bold hover:underline text-left cursor-pointer w-fit leading-tight mt-0.5">Log Out</button>
                   </motion.div>
                </div>
             ) : (
                <div className="w-full text-center py-4 bg-gray-50 dark:bg-slate-800 rounded-2xl text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase whitespace-nowrap">?</div>
             )}
          </div>
        </div>
      </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <motion.aside 
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        animate={{ width: isHovered ? 280 : 88 }}
        transition={{ type: 'spring', damping: 25, stiffness: 350 }}
        className="bg-white dark:bg-slate-900 border-r border-gray-100 dark:border-slate-800 h-screen hidden md:flex flex-col z-30 shadow-2xl dark:shadow-none overflow-hidden cursor-default transition-colors duration-200"
      >
        {content}
      </motion.aside>

      {/* Mobile Drawer Overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[80] md:hidden"
              onClick={onMobileClose}
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 bottom-0 left-0 w-80 bg-white dark:bg-slate-900 z-[90] md:hidden shadow-2xl border-r border-gray-100 dark:border-slate-800 flex flex-col h-screen transition-colors duration-200"
            >
              {content}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

function ProductModal({ isOpen, close, onAdd, defaultCat, onOpenScanner, initialBarcode, usdRate }: any) {
  const [data, setData] = useState<any>({ 
    name: '', 
    category: defaultCat === 'dashboard' || defaultCat === 'trash' ? 'clothing' : defaultCat, 
    subcategory: '', 
    quantity: '', 
    unit: 'dona', 
    price: '',
    barcode: initialBarcode || '',
    color: '',
    minLimit: '10'
  });

  const [priceInUsd, setPriceInUsd] = useState('');

  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' }
      });
      setStream(mediaStream);
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }
      }, 100);
    } catch (err) {
      console.error("Kamerani ishga tushirishda xato:", err);
      alert("Kamerani ishga tushirib bo'lmadi. Iltimos, kamera ruxsatini tekshiring yoki rasm yuklang.");
    }
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = 400;
      canvas.height = 300;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        setData((prev: any) => ({ ...prev, imageUrl: dataUrl }));
        stopCamera();
      }
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setCameraActive(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = 400;
          canvas.height = 300;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
            setData((prev: any) => ({ ...prev, imageUrl: dataUrl }));
          }
        };
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  // Close camera on modal unmount or close
  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [stream]);

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
    }
  }, [isOpen]);

  // Sinc dollar price when soom price changes or rate changes
  useEffect(() => {
    if (isOpen) {
      if (data.price !== '' && !isNaN(Number(data.price))) {
        setPriceInUsd((Number(data.price) / usdRate).toFixed(2));
      } else {
        setPriceInUsd('');
      }
    }
  }, [data.price, usdRate, isOpen]);

  const handleSoomChange = (val: string) => {
    setData((prev: any) => ({ ...prev, price: val }));
    if (val !== '' && !isNaN(Number(val))) {
      setPriceInUsd((Number(val) / usdRate).toFixed(2));
    } else {
      setPriceInUsd('');
    }
  };

  const handleUsdChange = (val: string) => {
    setPriceInUsd(val);
    if (val !== '' && !isNaN(Number(val))) {
      setData((prev: any) => ({ ...prev, price: Math.round(Number(val) * usdRate) }));
    } else {
      setData((prev: any) => ({ ...prev, price: '' }));
    }
  };

  // Reset or update category when defaultCat changes
  useEffect(() => {
    setData((d: any) => ({
      ...d,
      category: defaultCat === 'dashboard' || defaultCat === 'trash' ? 'clothing' : defaultCat,
      barcode: initialBarcode || d.barcode || '',
    }));
  }, [defaultCat, isOpen, initialBarcode]);

  if (!isOpen) return null;

  const showColorOption = data.category === 'clothing' || data.category === 'fabric';

  const COLOR_PALETTE = [
    { name: 'Qora', hex: '#1A1A1A' },
    { name: 'Oq', hex: '#FFFFFF', border: true },
    { name: 'Qizil', hex: '#EF4444' },
    { name: "Ko'k", hex: '#3B82F6' },
    { name: 'Yashil', hex: '#10B981' },
    { name: 'Sariq', hex: '#F59E0B' },
    { name: 'Jigarrang', hex: '#78350F' },
    { name: 'Kulrang', hex: '#6B7280' },
  ];

  const generateRandomBarcode = () => {
    const randomVal = '400' + Math.floor(1000000 + Math.random() * 9000000);
    setData((d: any) => ({ ...d, barcode: randomVal }));
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/40 backdrop-blur-md overflow-y-auto">
      <motion.div initial={{scale: 0.9, opacity:0}} animate={{scale:1, opacity:1}} className="bg-white w-full max-w-lg rounded-[3rem] p-8 md:p-10 shadow-3xl my-8">
        <div className="flex items-center justify-between mb-6">
            <h2 className="text-3xl font-black tracking-tight">Yangi Mahsulot</h2>
            <button onClick={close} className="p-2 hover:bg-gray-100 rounded-full text-gray-400">×</button>
        </div>
        <form onSubmit={e => { e.preventDefault(); onAdd({ ...data, quantity: Number(data.quantity) || 0, price: Number(data.price) || 0, minLimit: Number(data.minLimit) || 10 }); close(); }} className="space-y-5">
          {/* Custom Product Photo Section */}
          <div className="p-5 bg-slate-50 border border-slate-100 rounded-3xl space-y-3">
            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block">Mahsulot Rasmi (Photo)</label>
            
            {cameraActive ? (
              <div className="space-y-3 animate-in fade-in duration-200">
                <div className="relative w-full aspect-[4/3] bg-black rounded-2xl overflow-hidden shadow-inner border border-gray-200">
                  <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover transform -scale-x-100" />
                  <div className="absolute top-3 left-3 bg-red-600/85 px-2.5 py-1 rounded-full text-white text-[9px] font-black uppercase tracking-widest animate-pulse flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-white rounded-full" />
                    LIVE KAMERA
                  </div>
                </div>
                <div className="flex gap-2.5">
                  <button 
                    type="button" 
                    onClick={capturePhoto} 
                    className="flex-1 py-3 bg-black text-white hover:bg-slate-900 rounded-xl font-black text-[10px] uppercase tracking-wider transition-all duration-150 shadow-md shadow-slate-100 active:scale-95 cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Camera size={14} />
                    RASMGA OLISH
                  </button>
                  <button 
                    type="button" 
                    onClick={stopCamera} 
                    className="px-4 py-3 bg-white border border-gray-200 hover:border-black text-gray-700 hover:text-black rounded-xl font-black text-[10px] uppercase tracking-wider transition-all duration-150 cursor-pointer"
                  >
                    YOPISH
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-4">
                {data.imageUrl ? (
                  <div className="relative w-20 h-15 rounded-xl overflow-hidden border border-gray-200 flex-shrink-0 group">
                    <img src={data.imageUrl} alt="Rasm" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                    <button 
                      type="button" 
                      onClick={() => setData({ ...data, imageUrl: '' })}
                      className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center text-white text-[9px] font-black uppercase cursor-pointer"
                    >
                      O'chirish
                    </button>
                  </div>
                ) : (
                  <div className="w-20 h-15 rounded-xl bg-gray-200/50 border border-gray-200 flex items-center justify-center text-xl text-gray-400 select-none flex-shrink-0">
                    📦
                  </div>
                )}
                
                <div className="flex-1 flex flex-wrap gap-2">
                  <button 
                    type="button" 
                    onClick={startCamera} 
                    className="px-4 py-3 bg-white border border-gray-200 hover:border-black rounded-xl font-black text-[10px] uppercase tracking-widest transition-all cursor-pointer flex items-center gap-1.5 text-gray-800"
                  >
                    <Camera size={13} className="text-gray-500" />
                    Kamerali Rasm
                  </button>
                  
                  <label className="px-4 py-3 bg-white border border-gray-200 hover:border-black rounded-xl font-black text-[10px] uppercase tracking-widest transition-all cursor-pointer flex items-center gap-1.5 text-gray-800">
                    <span>Fayl Yuklash</span>
                    <input 
                      type="file" 
                      accept="image/*" 
                      onChange={handleFileChange} 
                      className="hidden" 
                    />
                  </label>
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 mb-1 block">Nomi nima?</label>
            <input required className="w-full px-6 py-3.5 bg-gray-50 rounded-2xl outline-none border-2 border-transparent focus:border-black focus:bg-white transition-all font-bold text-sm" placeholder="Masalan: Klassik qora shim" value={data.name} onChange={e => setData({...data, name: e.target.value})} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 mb-1 block">Bo'lim</label>
              <select className="w-full px-5 py-3.5 bg-gray-50 rounded-2xl outline-none font-bold border-2 border-transparent focus:border-black text-sm" value={data.category} onChange={e => setData({...data, category: e.target.value as any, subcategory: '', color: ''})}>
                {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 mb-1 block">Turi (Seh)</label>
              <select className="w-full px-5 py-3.5 bg-gray-50 rounded-2xl outline-none font-bold border-2 border-transparent focus:border-black text-sm" value={data.subcategory} onChange={e => setData({...data, subcategory: e.target.value})}>
                <option value="">Turi tanlang...</option>
                {SUB_CATEGORIES[data.category]?.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 mb-1 block">Nechta keldi?</label>
              <input type="number" required className="w-full px-5 py-3.5 bg-gray-50 rounded-2xl outline-none font-bold border-2 border-transparent focus:border-black text-sm" placeholder="Masalan: 100" value={data.quantity} onChange={e => setData({...data, quantity: e.target.value})} />
            </div>
            <div>
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 mb-1 block">Birlik</label>
                <input className="w-full px-5 py-3.5 bg-gray-50 rounded-2xl outline-none font-bold border-2 border-transparent focus:border-black text-sm" placeholder="Masalan: dona" value={data.unit} onChange={e => setData({...data, unit: e.target.value})} />
            </div>
          </div>
          <div>
            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 mb-1 block">Kam qolganda ogohlantirish (Minimal chegara/muhit)</label>
            <input type="number" required className="w-full px-5 py-3.5 bg-amber-50/50 border border-amber-100 text-amber-900 rounded-2xl outline-none font-bold focus:border-amber-500 focus:bg-white text-sm" placeholder="Masalan: 10" value={data.minLimit} onChange={e => setData({...data, minLimit: e.target.value})} />
            <span className="text-[10px] text-amber-500 font-bold ml-1 block mt-1">Siz ko'rsatgan ushbu miqdordan kam qolsa dashboardda doimiy ogohlantirish ko'rsatiladi.</span>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 mb-1 block font-mono">NARXI (SO'MDA)</label>
              <input type="number" className="w-full px-5 py-3.5 bg-gray-50 rounded-2xl outline-none font-bold border-2 border-transparent focus:border-black text-sm" placeholder="Narx..." value={data.price} onChange={e => handleSoomChange(e.target.value)} />
            </div>
            <div>
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 mb-1 block font-mono">NARXI (DOLLARDА)</label>
              <input type="number" step="any" className="w-full px-5 py-3.5 bg-emerald-50 text-emerald-600 rounded-2xl outline-none font-bold border-2 border-transparent focus:border-emerald-500 text-sm focus:bg-white transition-all font-mono" placeholder="~ $0.00" value={priceInUsd} onChange={e => handleUsdChange(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 mb-1 block">Shtrixkod (Barcode)</label>
            <div className="flex gap-1.5">
              <input className="flex-1 w-full px-4 py-3.5 bg-gray-50 rounded-2xl outline-none font-bold border-2 border-transparent focus:border-black text-xs font-mono" placeholder="Kod..." value={data.barcode} onChange={e => setData({...data, barcode: e.target.value})} />
              <button type="button" onClick={() => onOpenScanner((code: string) => setData((prev: any) => ({ ...prev, barcode: code })))} className="p-3 bg-gray-100 hover:bg-black hover:text-white rounded-xl transition-all cursor-pointer flex items-center justify-center border border-gray-150" title="Shtrixkod Skanerlash">
                <QrCode size={16} />
              </button>
              <button type="button" onClick={generateRandomBarcode} className="p-3 bg-gray-100 hover:bg-black hover:text-white rounded-xl text-[9px] font-black uppercase transition-all cursor-pointer border border-gray-150" title="Tasodifiy kod yaratish">
                +KOD
              </button>
            </div>
          </div>

          {/* Color Palette displays conditionally if 'clothing' or 'fabric' */}
          {showColorOption && (
            <div className="space-y-2 animate-in slide-in-from-top duration-300">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 block">Mahsulot Rangi</label>
              <div className="flex flex-wrap items-center gap-2">
                {COLOR_PALETTE.map(c => (
                  <button 
                    key={c.name}
                    type="button"
                    onClick={() => setData({ ...data, color: c.name })}
                    className={`w-8 h-8 rounded-full border-2 transition-all hover:scale-110 active:scale-90 flex items-center justify-center cursor-pointer`}
                    style={{ 
                      backgroundColor: c.hex, 
                      borderColor: data.color === c.name ? '#000000' : (c.border ? '#E5E7EB' : 'transparent'),
                    }}
                    title={c.name}
                  >
                    {data.color === c.name && (
                      <span className={`w-2 h-2 rounded-full ${c.name === 'Oq' ? 'bg-black' : 'bg-white'}`} />
                    )}
                  </button>
                ))}
                <input 
                  type="text" 
                  placeholder="Rang nomi..."
                  value={data.color}
                  onChange={e => setData({ ...data, color: e.target.value })}
                  className="px-4 py-2 bg-gray-50 rounded-xl outline-none font-bold border-2 border-transparent focus:border-black text-xs flex-1 max-w-[150px]"
                />
              </div>
            </div>
          )}
          
          <div className="pt-4 flex gap-4">
             <button type="button" onClick={close} className="flex-1 py-4 font-black text-gray-400 hover:text-black transition-colors uppercase tracking-widest text-xs">BEKOR QILISH</button>
             <button type="submit" className="flex-2 py-4 bg-black text-white rounded-[2rem] font-black uppercase tracking-widest shadow-2xl shadow-gray-200 hover:scale-[1.02] active:scale-95 transition-all text-xs">SAQLASH</button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

function ActionModal({ isOpen, close, product, type, onConfirm, usdRate, defaultQty }: any) {
    const [data, setData] = useState<any>({
        quantity: defaultQty !== undefined ? defaultQty : '',
        price: product?.price || '',
        discount: 0
    });
    const [priceInUsd, setPriceInUsd] = useState('');

    useEffect(() => {
        if (isOpen && product) {
            setData({
                quantity: defaultQty !== undefined ? defaultQty : '',
                price: product.price || '',
                discount: 0
            });
            setPriceInUsd(product.price ? (product.price / usdRate).toFixed(2) : '');
        }
    }, [isOpen, product, usdRate, defaultQty]);

    const handleSoomChange = (val: string) => {
        setData((prev: any) => ({ ...prev, price: val }));
        if (val !== '' && !isNaN(Number(val))) {
            setPriceInUsd((Number(val) / usdRate).toFixed(2));
        } else {
            setPriceInUsd('');
        }
    };

    const handleUsdChange = (val: string) => {
        setPriceInUsd(val);
        if (val !== '' && !isNaN(Number(val))) {
            setData((prev: any) => ({ ...prev, price: Math.round(Number(val) * usdRate) }));
        } else {
            setData((prev: any) => ({ ...prev, price: '' }));
        }
    };

    if (!isOpen || !product) return null;

    const total = (Number(data.quantity) * Number(data.price)) - Number(data.discount);
    const isOverStock = type === 'chiqim' && Number(data.quantity) > product.quantity;

    return (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-black/40 backdrop-blur-md">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white w-full max-w-md rounded-[2.5rem] p-10 shadow-3xl">
                <div className="flex items-center gap-4 mb-8">
                    <div className={`p-4 rounded-3xl ${type === 'kirim' ? 'bg-emerald-50 text-emerald-500' : 'bg-rose-50 text-rose-500'}`}>
                        {type === 'kirim' ? <ArrowUp size={24} /> : <ArrowDown size={24} />}
                    </div>
                    <div>
                        <h2 className="text-2xl font-black tracking-tight">{type === 'kirim' ? 'Mahsulot Qabul' : 'Mahsulot Sotish'}</h2>
                        <p className="text-sm font-bold text-gray-400">{product.name}</p>
                    </div>
                </div>

                <form onSubmit={e => { e.preventDefault(); if (isOverStock) return; onConfirm(product, type, Number(data.quantity), Number(data.price), Number(data.discount)); close(); }} className="space-y-6">
                    <div>
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 mb-1 block">Miqdor ({product.unit})</label>
                        <input required type="number" className="w-full px-6 py-4 bg-gray-50 rounded-2xl outline-none font-bold border-2 border-transparent focus:border-black" placeholder="Masalan: 10" value={data.quantity} onChange={e => setData({ ...data, quantity: e.target.value })} />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 mb-1 block">Narxi (So'mda)</label>
                            <input required type="number" className="w-full px-5 py-4 bg-gray-50 rounded-2xl outline-none font-bold border-2 border-transparent focus:border-black text-sm" value={data.price} onChange={e => handleSoomChange(e.target.value)} />
                        </div>
                        <div>
                            <label className="text-[10px] font-black text-emerald-600 uppercase tracking-widest ml-1 mb-1 block font-mono">Narxi (Usd)</label>
                            <input type="number" step="any" className="w-full px-5 py-4 bg-emerald-50 text-emerald-600 rounded-2xl outline-none border-2 border-transparent focus:border-emerald-500 text-sm font-mono font-bold" placeholder="~ $0.00" value={priceInUsd} onChange={e => handleUsdChange(e.target.value)} />
                        </div>
                    </div>
                    {type === 'chiqim' && (
                        <div>
                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 mb-1 block">Chegirma (Umumiy summadan)</label>
                            <input type="number" className="w-full px-6 py-4 bg-rose-50/50 rounded-2xl outline-none font-bold border-2 border-transparent focus:border-rose-500" placeholder="0" value={data.discount} onChange={e => setData({ ...data, discount: e.target.value })} />
                        </div>
                    )}

                    {isOverStock && (
                        <div className="p-4 bg-rose-50 text-rose-600 rounded-2xl text-xs font-bold border border-rose-100 flex items-center gap-2 animate-bounce">
                            <AlertTriangle size={16} /> Omborda yetarli mahsulot yo'q! (Mavjud: {product.quantity} {product.unit})
                        </div>
                    )}

                    <div className="p-6 bg-slate-900 border border-slate-950 text-white rounded-[2rem] space-y-3">
                        <div className="flex justify-between text-[11px] font-bold text-gray-400">
                            <span>Jami {data.quantity || 0} x {Number(data.price || 0).toLocaleString()} so'm:</span>
                            <span>{(Number(data.quantity) * Number(data.price)).toLocaleString()} so'm</span>
                        </div>
                        <div className="flex justify-between text-[11px] font-bold text-gray-550 font-mono text-emerald-400">
                            <span>Jami dollarda:</span>
                            <span>${((Number(data.quantity) * Number(data.price)) / usdRate).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                        </div>
                        {type === 'chiqim' && Number(data.discount) > 0 && (
                            <div className="flex justify-between text-[11px] font-bold text-rose-300 border-t border-slate-800/60 pt-1.5">
                                <span>Chegirma:</span>
                                <span>
                                    -{Number(data.discount).toLocaleString()} so'm (~${(Number(data.discount) / usdRate).toFixed(2)})
                                </span>
                            </div>
                        )}
                        <div className="flex flex-col pt-3 border-t border-slate-800">
                            <div className="flex justify-between text-base font-black">
                                <span>Yakuniy so'mda:</span>
                                <span className={type === 'kirim' ? 'text-emerald-400' : 'text-rose-400'}>
                                    {total.toLocaleString()} so'm
                                </span>
                            </div>
                            <div className="flex justify-between text-xs font-bold text-gray-400 mt-1 font-mono">
                                <span>USD to'lov qiymati:</span>
                                <span className={type === 'kirim' ? 'text-emerald-450' : 'text-rose-450'}>
                                    ${(total / usdRate).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="pt-4 flex gap-4">
                        <button type="button" onClick={close} className="flex-1 py-5 font-black text-gray-400 hover:text-black transition-colors uppercase tracking-widest">Bekor</button>
                        <button type="submit" disabled={isOverStock} className={`flex-2 py-5 text-white rounded-[2rem] font-black uppercase tracking-widest shadow-2xl transition-all hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed ${type === 'kirim' ? 'bg-emerald-500 shadow-emerald-100' : 'bg-rose-500 shadow-rose-100'}`}>
                            TASDIQLASH
                        </button>
                    </div>
                </form>
            </motion.div>
        </div>
    );
}

function ProductDetailsModal({ isOpen, close, product, transactions, usdRate, userRole }: any) {
  const [editingLimit, setEditingLimit] = useState(false);
  const [tempLimit, setTempLimit] = useState(product?.minLimit ?? 10);

  const [editingPrice, setEditingPrice] = useState(false);
  const [tempPrice, setTempPrice] = useState(product?.price ?? 0);

  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [savingImage, setSavingImage] = useState(false);
  const [qrUrl, setQrUrl] = useState<string>('');

  useEffect(() => {
    if (product?.id) {
      QRCode.toDataURL(product.id, { margin: 1, width: 256 }, (err, url) => {
        if (!err) {
          setQrUrl(url);
        } else {
          console.error("QR kod yaratishda xato:", err);
        }
      });
    } else {
      setQrUrl('');
    }
  }, [product]);

  useEffect(() => {
    if (product) {
      setTempLimit(product.minLimit ?? 10);
      setEditingLimit(false);
      setTempPrice(product.price ?? 0);
      setEditingPrice(false);
    }
  }, [product]);

  const handlePrintQr = () => {
    if (!qrUrl) return;

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const iframeDoc = iframe.contentWindow?.document;
    if (iframeDoc) {
      iframeDoc.open();
      iframeDoc.write(`
        <html>
          <head>
            <title>${product.name} QR Code</title>
            <style>
              @page {
                size: 50mm 30mm;
                margin: 0;
              }
              body {
                margin: 0;
                padding: 0;
                width: 50mm;
                height: 30mm;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                font-family: Arial, sans-serif;
                box-sizing: border-box;
                background-color: #fff;
              }
              .container {
                width: 100%;
                height: 100%;
                display: flex;
                flex-direction: row;
                align-items: center;
                justify-content: center;
                padding: 2mm;
                box-sizing: border-box;
                gap: 2mm;
              }
              .qr-wrapper {
                display: flex;
                align-items: center;
                justify-content: center;
                width: 25mm;
                height: 25mm;
                flex-shrink: 0;
              }
              .qr-image {
                max-width: 100%;
                max-height: 100%;
                object-fit: contain;
              }
              .info {
                display: flex;
                flex-direction: column;
                align-items: flex-start;
                justify-content: center;
                min-width: 0;
                flex: 1;
                text-align: left;
              }
              .title {
                font-size: 7.5pt;
                font-weight: bold;
                margin: 0 0 1mm 0;
                color: #000;
                word-break: break-word;
                line-height: 1.1;
                width: 100%;
                display: -webkit-box;
                -webkit-line-clamp: 2;
                -webkit-box-orient: vertical;
                overflow: hidden;
              }
              .id-label {
                font-size: 5pt;
                color: #555;
                font-weight: bold;
                text-transform: uppercase;
                margin: 1mm 0 0 0;
              }
              .id-value {
                font-family: monospace;
                font-size: 6pt;
                font-weight: bold;
                margin: 0;
                color: #000;
                width: 100%;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
              }
              .price-value {
                font-size: 8pt;
                font-weight: bold;
                color: #000;
                margin: 1.5mm 0 0 0;
                white-space: nowrap;
              }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="qr-wrapper">
                <img class="qr-image" src="\${qrUrl}" />
              </div>
              <div class="info">
                <div class="title">\${product.name}</div>
                <div class="id-label">Mahsulot ID:</div>
                <div class="id-value">\${product.id}</div>
                \${product.price ? \`<div class="price-value">\${product.price.toLocaleString()} so'm</div>\` : ''}
              </div>
            </div>
          </body>
        </html>
      `);
      iframeDoc.close();

      setTimeout(() => {
        try {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
        } catch (e) {
          console.warn("Chop etish muvaffaqiyatsiz tugadi:", e);
        }
        setTimeout(() => {
          try {
            document.body.removeChild(iframe);
          } catch (e) {
            console.warn("Iframe-ni o'chirish imkoni bo'lmadi:", e);
          }
        }, 1000);
      }, 500);
    }
  };

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' }
      });
      setStream(mediaStream);
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }
      }, 100);
    } catch (err) {
      console.error("Kamerani ishga tushirishda xato:", err);
      alert("Kamerani ishga tushirib bo'lmadi. Iltimos, kamera ruxsatini tekshiring yoki rasm yuklang.");
    }
  };

  const capturePhoto = async () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = 400;
      canvas.height = 300;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        setSavingImage(true);
        try {
          await updateProductImage(product.id, dataUrl);
        } catch (err) {
          console.error(err);
        } finally {
          setSavingImage(false);
          stopCamera();
        }
      }
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setCameraActive(false);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = async () => {
          const canvas = document.createElement('canvas');
          canvas.width = 400;
          canvas.height = 300;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
            setSavingImage(true);
            try {
              await updateProductImage(product.id, dataUrl);
            } catch (err) {
              console.error(err);
            } finally {
              setSavingImage(false);
            }
          }
        };
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const removePhoto = async () => {
    if (confirm("Haqiqatan ham mahsulot rasmini o'chirmoqchimisiz?")) {
      setSavingImage(true);
      try {
        await updateProductImage(product.id, '');
      } catch (err) {
        console.error(err);
      } finally {
        setSavingImage(false);
      }
    }
  };

  // Close camera on modal unmount or close
  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [stream]);

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
    }
  }, [isOpen]);

  if (!isOpen || !product) return null;

  const productTx = transactions.filter((t: any) => t.productId === product.id);
  const isLowStock = product.quantity <= (product.minLimit ?? 10);

  const handleSaveLimit = async () => {
    await updateProductMinLimit(product.id, Number(tempLimit) || 0);
    // Locally mutate the product reference as standard in simple state lists if needed,
    // though the snapshot stream will automatically update it globally in real-time.
    setEditingLimit(false);
  };

  const handleSavePrice = async () => {
    if (userRole !== 'admin') {
      alert("Xatolik: Narxni o'zgartirish faqat Boshqaruvchi (Admin)lar uchun ruxsat etilgan!");
      return;
    }
    await updateProductPrice(product.id, Number(tempPrice) || 0);
    setEditingPrice(false);
  };

  return (
    <div className="fixed inset-0 z-[105] flex items-center justify-center p-6 bg-black/40 backdrop-blur-md">
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white w-full max-w-2xl rounded-[2.5rem] p-8 md:p-10 shadow-3xl max-h-[85vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between pb-6 border-b border-gray-100 flex-shrink-0">
          <div>
            <h2 className="text-xl md:text-2xl font-black tracking-tight">{product.name}</h2>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">{product.category} // {product.subcategory || 'Boshqa'}</p>
          </div>
          <button onClick={close} className="p-2 hover:bg-gray-100 rounded-full text-2xl text-gray-400 hover:text-black font-bold">×</button>
        </div>

        <div className="flex-1 overflow-y-auto py-6 space-y-6">
          {/* Photo Showcase & Camera/Uploader widget */}
          <div className="p-5 bg-slate-50 border border-slate-100 rounded-3xl space-y-3">
            <div className="flex items-center justify-between pb-1 border-b border-gray-100">
              <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block">Mahsulot Rasmi (Photo)</span>
              {product.imageUrl && !cameraActive && (
                <button 
                  type="button" 
                  onClick={removePhoto} 
                  className="text-[9.5px] font-black text-rose-500 hover:text-rose-700 uppercase tracking-wider cursor-pointer"
                >
                  Rasmni O'chirish
                </button>
              )}
            </div>

            {cameraActive ? (
              <div className="space-y-3 animate-in fade-in duration-200">
                <div className="relative w-full aspect-[4/3] max-h-64 bg-black rounded-2xl overflow-hidden shadow-inner border border-gray-200">
                  <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover transform -scale-x-100" />
                  <div className="absolute top-3 left-3 bg-red-600/85 px-2.5 py-1 rounded-full text-white text-[9px] font-black uppercase tracking-widest animate-pulse flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-white rounded-full" />
                    LIVE KAMERA
                  </div>
                </div>
                <div className="flex gap-2.5">
                  <button 
                    type="button" 
                    onClick={capturePhoto} 
                    disabled={savingImage}
                    className="flex-1 py-3 bg-black text-white hover:bg-slate-900 rounded-xl font-black text-[10px] uppercase tracking-wider transition-all duration-150 shadow-md shadow-slate-100 active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <Camera size={14} />
                    {savingImage ? "SAQLANMOQDA..." : "RASMGA OLISH VA SAQLASH"}
                  </button>
                  <button 
                    type="button" 
                    onClick={stopCamera} 
                    className="px-4 py-3 bg-white border border-gray-200 hover:border-black text-gray-700 hover:text-black rounded-xl font-black text-[10px] uppercase tracking-wider transition-all duration-150 cursor-pointer"
                  >
                    BEKOR QILISH
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row items-center gap-4">
                {product.imageUrl ? (
                  <div className="relative w-32 aspect-[4/3] rounded-2xl overflow-hidden border border-gray-200 flex-shrink-0 bg-white">
                    <img src={product.imageUrl} alt={product.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                  </div>
                ) : (
                  <div className="w-32 aspect-[4/3] rounded-2xl bg-gray-200/50 border border-gray-200 flex items-center justify-center text-3xl text-gray-400 select-none flex-shrink-0">
                    📦
                  </div>
                )}
                
                <div className="flex-1 space-y-2 text-center sm:text-left">
                  <p className="text-xs text-gray-500 leading-relaxed font-semibold">
                    {product.imageUrl ? "Ushbu mahsulot uchun tasvir sozlangan. Uni yangilashingiz yoki o'chirishingiz mumkin." : "Ushbu mahsulotda rasm mavjud emas. Kamera orqali suratga oling yoki yuklang."}
                  </p>
                  
                  <div className="flex flex-wrap justify-center sm:justify-start gap-2">
                    <button 
                      type="button" 
                      onClick={startCamera} 
                      disabled={savingImage}
                      className="px-3.5 py-2.5 bg-white border border-gray-200 hover:border-black rounded-xl font-black text-[10px] uppercase tracking-widest transition-all cursor-pointer flex items-center gap-1.5 text-gray-800 disabled:opacity-50"
                    >
                      <Camera size={13} className="text-gray-500" />
                      Yangi rasm olish
                    </button>
                    
                    <label className="px-3.5 py-2.5 bg-white border border-gray-200 hover:border-black rounded-xl font-black text-[10px] uppercase tracking-widest transition-all cursor-pointer flex items-center gap-1.5 text-gray-800 disabled:opacity-50">
                      <span>Fayl yuklash</span>
                      <input 
                        type="file" 
                        accept="image/*" 
                        onChange={handleFileChange} 
                        disabled={savingImage}
                        className="hidden" 
                      />
                    </label>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className={`p-5 rounded-2xl flex flex-col justify-center border transition-all duration-300 ${isLowStock ? 'bg-amber-50/50 border-amber-200 text-amber-900' : 'bg-gray-50 border-transparent text-gray-900'}`}>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black text-gray-400 uppercase block tracking-wider">Mavjud zaxira</span>
                {isLowStock && (
                  <span className="bg-rose-500 text-white text-[8px] font-black uppercase px-2 py-0.5 rounded-full animate-pulse">
                    Kam!
                  </span>
                )}
              </div>
              <span className={`text-xl font-black mt-1 ${isLowStock ? 'text-rose-600' : 'text-gray-900'}`}>
                {product.quantity} <span className="text-xs text-gray-400 uppercase font-bold">{product.unit}</span>
              </span>
              <div className="mt-2.5 pt-2 border-t border-dashed border-gray-200/80 flex flex-col gap-1 text-[11px]">
                {editingLimit ? (
                  <div className="flex items-center gap-1.5 mt-1" onClick={e => e.stopPropagation()}>
                    <input 
                      type="number" 
                      className="w-14 px-1.5 py-1 bg-white border border-gray-300 rounded font-bold text-xs outline-none text-gray-900 font-mono" 
                      value={tempLimit} 
                      onChange={e => setTempLimit(e.target.value)} 
                    />
                    <button onClick={handleSaveLimit} className="px-2 py-1 bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-[8.5px] rounded tracking-wider cursor-pointer">
                      SAQLASH
                    </button>
                    <button onClick={() => setEditingLimit(false)} className="px-1.5 py-1 bg-gray-250 hover:bg-gray-300 text-gray-700 font-extrabold text-[8.5px] rounded tracking-wider cursor-pointer">
                      X
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between font-bold text-gray-450">
                    <span>Min limit: <strong className="text-amber-600">{product.minLimit ?? 10} {product.unit}</strong></span>
                    <button onClick={() => setEditingLimit(true)} className="text-[9px] text-indigo-600 hover:underline hover:text-indigo-800 uppercase font-extrabold cursor-pointer">
                      O'zgartirish
                    </button>
                  </div>
                )}
              </div>
            </div>
            <div className="p-5 bg-gray-50 rounded-2xl flex flex-col justify-center relative group/price">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-black text-gray-400 uppercase block tracking-wider">Dona narxi</span>
                {editingPrice ? (
                  <span className="text-[9px] text-amber-500 font-black uppercase">Tahrirlash</span>
                ) : (
                  userRole === 'admin' ? (
                    <button 
                      onClick={() => setEditingPrice(true)} 
                      className="text-[9px] text-indigo-600 hover:underline hover:text-indigo-800 uppercase font-extrabold cursor-pointer"
                    >
                      O'zgartirish
                    </button>
                  ) : (
                    <span 
                      className="text-[9px] text-gray-400 font-extrabold flex items-center gap-0.5" 
                      title="Narxni o'zgartirish faqat Adminlar uchun ruxsat etilgan"
                    >
                      <Lock size={8} /> Bloklangan
                    </span>
                  )
                )}
              </div>
              {editingPrice ? (
                <div className="flex flex-col gap-1.5 mt-1" onClick={e => e.stopPropagation()}>
                  <div className="flex items-center gap-1.5">
                    <input 
                      type="number" 
                      className="w-full px-2 py-1 bg-white border border-gray-300 rounded font-bold text-xs outline-none text-gray-900 font-mono" 
                      value={tempPrice} 
                      onChange={e => setTempPrice(e.target.value)} 
                    />
                    <span className="text-xs font-bold text-gray-500 font-sans">so'm</span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <button onClick={handleSavePrice} className="px-2 py-1 bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-[8.5px] rounded tracking-wider cursor-pointer">
                      SAQLASH
                    </button>
                    <button onClick={() => setEditingPrice(false)} className="px-1.5 py-1 bg-gray-250 hover:bg-gray-300 text-gray-700 font-extrabold text-[8.5px] rounded tracking-wider cursor-pointer">
                      X
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <span className="text-sm font-black text-slate-800 leading-tight">{product.price?.toLocaleString() || 0} so'm</span>
                  <span className="text-xs font-bold text-emerald-600 font-mono">
                    ${product.price ? (product.price / usdRate).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0.00'}
                  </span>
                </>
              )}
            </div>
            <div className="p-5 bg-gray-50 rounded-2xl flex flex-col justify-center">
              <span className="text-[10px] font-black text-gray-400 uppercase block tracking-wider mb-1">Jami valyuta</span>
              <span className="text-sm font-black text-blue-600 leading-tight">{((product.price || 0) * product.quantity).toLocaleString()} so'm</span>
              <span className="text-xs font-bold text-blue-500 font-mono">
                ${product.price ? (((product.price || 0) * product.quantity) / usdRate).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0.00'}
              </span>
            </div>
          </div>

          {(product.barcode || product.color) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {product.barcode && (
                <div className="p-4 bg-emerald-50 text-emerald-800 border border-emerald-100 rounded-2xl flex items-center justify-between font-bold">
                  <div>
                    <span className="text-[9.5px] font-black text-emerald-600 block uppercase tracking-wider">Shtrixkod kodi (Barcode)</span>
                    <span className="text-sm font-mono tracking-wider">{product.barcode}</span>
                  </div>
                  <span className="tracking-tighter font-black text-lg select-none text-emerald-400">█║▌║║▌║</span>
                </div>
              )}
              {product.color && (
                <div className="p-4 bg-gray-50 border border-gray-100 rounded-2xl flex items-center gap-3 font-bold">
                  <span 
                    className="w-5 h-5 rounded-full border border-gray-200 block shadow-inner" 
                    style={{ 
                      backgroundColor: product.color === 'Oq' ? '#FFFFFF' : 
                                      product.color === 'Qora' ? '#1A1A1A' : 
                                      product.color === 'Qizil' ? '#EF4444' : 
                                      product.color === "Ko'k" ? '#3B82F6' : 
                                      product.color === 'Yashil' ? '#10B981' : 
                                      product.color === 'Sariq' ? '#F59E0B' : 
                                      product.color === 'Jigarrang' ? '#78350F' : 
                                      product.color === 'Kulrang' ? '#6B7280' : 
                                      '#805AD5'
                    }}
                  />
                  <div>
                    <span className="text-[9.5px] font-black text-gray-400 block uppercase tracking-wider">Tanlangan Rang</span>
                    <span className="text-sm text-gray-800">{product.color}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* QR Code Section for Product ID */}
          <div className="p-5 bg-gradient-to-br from-indigo-50/20 to-slate-50 border border-slate-100 rounded-3xl flex flex-col sm:flex-row items-center justify-between gap-5">
            <div className="space-y-3 text-center sm:text-left">
              <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block flex items-center justify-center sm:justify-start gap-1.5">
                <QrCode size={13} className="text-indigo-500" />
                Skanerlash va qidirish uchun QR Kod
              </span>
              <p className="text-xs text-slate-500 font-semibold leading-relaxed max-w-sm">
                Sanoqli soniyalarda ushbu mahsulotni topish yoki unga kirim/chiqim amaliyotini bajarish uchun quyidagi QR kodni skanerlang.
              </p>
              <div className="flex flex-col gap-1 inline-block">
                <span className="text-[9.5px] font-black text-slate-400 uppercase tracking-wider block">Mahsulot ID raqami:</span>
                <code className="text-[11px] font-mono font-bold bg-slate-150/40 text-slate-600 px-2 py-1 rounded-lg">
                  {product.id}
                </code>
              </div>
            </div>

            <div className="relative p-3 bg-white rounded-2xl border border-gray-150/70 shadow-sm shrink-0 flex flex-col items-center justify-center gap-2">
              {qrUrl ? (
                <>
                  <img src={qrUrl} alt="Product QR Code" className="w-28 h-28 object-contain" />
                  <div className="flex flex-col sm:flex-row gap-1.5 w-full">
                    <button
                      type="button"
                      onClick={() => {
                        const link = document.createElement('a');
                        link.href = qrUrl;
                        link.download = `QR_Code_${product.name.replace(/\s+/g, '_')}.png`;
                        link.click();
                      }}
                      className="flex-1 flex items-center justify-center gap-1 px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-600 text-indigo-600 hover:text-white rounded-xl font-bold text-[9px] uppercase tracking-wider transition-all cursor-pointer border border-indigo-100/60 font-sans"
                    >
                      <Download size={11} />
                      <span>PNG</span>
                    </button>
                    <button
                      type="button"
                      onClick={handlePrintQr}
                      className="flex-1 flex items-center justify-center gap-1 px-2.5 py-1.5 bg-slate-50 hover:bg-slate-900 text-slate-700 hover:text-white rounded-xl font-bold text-[9px] uppercase tracking-wider transition-all cursor-pointer border border-slate-200 font-sans"
                    >
                      <Printer size={11} />
                      <span>Chop etish</span>
                    </button>
                  </div>
                </>
              ) : (
                <div className="w-28 h-28 bg-slate-100 rounded-2xl animate-pulse" />
              )}
            </div>
          </div>

          <div className="space-y-4">
             <h3 className="font-italic font-black text-md text-gray-500 uppercase tracking-wider">Harakatlar xronologiyasi ({productTx.length} ta)</h3>
             {productTx.length === 0 ? (
                 <div className="text-center py-10 text-gray-300 italic">Ushbu mahsulot bo'yicha amallar topilmadi.</div>
             ) : (
                 <div className="border border-gray-150 rounded-2xl divide-y divide-gray-155 overflow-hidden bg-white">
                   {productTx.map((tx: any) => (
                      <div key={tx.id} className="p-4 flex items-center justify-between text-sm hover:bg-gray-50/50 transition-colors">
                        <div>
                           <div className="flex items-center gap-2 mb-1">
                             <span className={`px-2 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-widest ${tx.type === 'kirim' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>{tx.type}</span>
                             <span className="font-bold text-gray-800">{tx.quantity} {product.unit}</span>
                           </div>
                           <span className="text-[10px] text-gray-400">{tx.createdAt?.toDate?.().toLocaleString('uz-UZ') || 'Hozir'}</span>
                        </div>
                        <div className="text-right flex flex-col justify-center">
                           <span className={`font-black ${tx.type === 'kirim' ? 'text-emerald-500' : 'text-rose-500'}`}>
                             {tx.totalAmount?.toLocaleString()} so'm
                           </span>
                           <span className="text-[10px] text-gray-500 font-mono font-bold block">
                             ~${tx.totalAmount ? (tx.totalAmount / usdRate).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0.00'}
                           </span>
                           {tx.discount > 0 && <span className="text-[10px] text-rose-400 font-bold italic">(-{tx.discount?.toLocaleString()} so'm chegirma)</span>}
                        </div>
                      </div>
                   ))}
                 </div>
             )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function ConfirmModal({ isOpen, close, title, message, actionLabel, onConfirm }: any) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-black/50 backdrop-blur-md">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }} 
        animate={{ scale: 1, opacity: 1 }} 
        className="bg-white w-full max-w-md rounded-[2.5rem] p-8 md:p-10 shadow-3xl text-center"
      >
        <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-6">
          <Trash2 size={28} />
        </div>
        
        <h2 className="text-xl font-black tracking-tight mb-3 text-slate-800">{title}</h2>
        <p className="text-sm font-bold text-gray-400 mb-8 leading-relaxed px-2">{message}</p>

        <div className="flex gap-4">
          <button 
            type="button" 
            onClick={close} 
            className="flex-1 py-4 font-black text-gray-400 hover:text-black transition-colors uppercase tracking-widest text-xs"
          >
            Bekor qilish
          </button>
          <button 
            type="button" 
            onClick={onConfirm} 
            className="flex-1 py-4 bg-rose-500 text-white rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl shadow-rose-100 transition-all hover:scale-105 active:scale-95 cursor-pointer"
          >
            {actionLabel || "Tasdiqlash"}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

export default function App() {
  const [active, setActive] = useState('dashboard');
  const [products, setProducts] = useState<Product[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [user, setUser] = useState<User | null>(null);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const saved = safeStorage.getItem('darkMode');
      if (saved !== null) return saved === 'true';
    }
    return false;
  });

  const [isScannerConnected, setIsScannerConnected] = useState<boolean>(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);

  const showAlert = (message: string, type: 'success' | 'info' | 'error' = 'error') => {
    setToast({ message, type });
  };

  // Redirect window.alert to our custom, beautiful toast notification to prevent sandboxed iframe SecurityErrors
  useEffect(() => {
    const originalAlert = window.alert;
    window.alert = (message: string) => {
      console.log("Intercepted alert inside iframe:", message);
      let type: 'success' | 'info' | 'error' = 'error';
      const msgLower = String(message).toLowerCase();
      if (msgLower.includes('muvaffaqiyatli') || msgLower.includes("qo'shildi") || msgLower.includes('yaratildi') || msgLower.includes('tashrif') || msgLower.includes('bajarildi') || msgLower.includes('tayyor')) {
        type = 'success';
      } else if (msgLower.includes("ma'lumot") || msgLower.includes('ulandi') || msgLower.includes("o'chirildi") || msgLower.includes('bildirishnoma') || msgLower.includes('ruxsat')) {
        type = 'info';
      }
      setToast({ message, type });
    };
    return () => {
      window.alert = originalAlert;
    };
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3500);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleToggleScanner = () => {
    setIsScannerConnected(prev => {
      const next = !prev;
      if (next) {
        playSuccessfulBeep();
        setToast({ message: "🔌 Tashqi shtrixkod skaneri muvaffaqiyatli ulandi va ishga tayyor!", type: 'success' });
      } else {
        setToast({ message: "🔌 Tashqi skaner o'chirildi", type: 'info' });
      }
      return next;
    });
  };

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    safeStorage.setItem('darkMode', String(darkMode));
  }, [darkMode]);

  // Browser Push Notifications setup
  const [notificationPermission, setNotificationPermission] = useState<string>(() => {
    try {
      if (typeof window !== 'undefined' && 'Notification' in window) {
        return Notification.permission;
      }
    } catch (e) {
      console.warn("Could not read Notification.permission:", e);
    }
    return 'unsupported';
  });
  
  const prevProductsRef = useRef<Product[]>([]);

  const requestNotificationPermission = async () => {
    try {
      if (!('Notification' in window)) {
        alert("Sizning brauzeringiz desktop bildirishnomalarni qo'llab-quvvatlamaydi.");
        return;
      }
      const permission = await Notification.requestPermission();
      setNotificationPermission(permission);
      if (permission === 'granted') {
        try {
          new Notification("🔔 Bildirishnomalar faollashtirildi!", {
            body: "Mahsulot zaxiralari minimal limitdan pastga tushganda sizga eslatma yuboramiz.",
            icon: "/favicon.ico"
          });
        } catch (innerErr) {
          console.warn("Could not fire confirmation Notification:", innerErr);
        }
      }
    } catch (err) {
      console.error("Ruxsat so'rashda xato:", err);
    }
  };

  const sendTestNotification = () => {
    try {
      if (!('Notification' in window)) return;
      if (Notification.permission === 'granted') {
        new Notification("🧪 Sinov bildirishnomasi", {
          body: "Dasturning desktop bildirishnoma tizimi sozlandi va muvaffaqiyatli ishlamoqda!",
          icon: "/favicon.ico"
        });
      } else {
        alert("Iltimos, avval bildirishnomalarga ruxsat bering!");
      }
    } catch (e) {
      console.warn("Could not send test notification:", e);
    }
  };

  const sendRemoteNotification = async (product: any, quantity: number, threshold: number) => {
    if (!emailEnabled && !smsEnabled) return;
    try {
      const response = await fetch('/api/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: emailAddress,
          phone: phoneNumber,
          productName: product.name,
          quantity,
          minLimit: threshold,
          unit: product.unit || 'ta',
          emailEnabled,
          smsEnabled
        })
      });
      const data = await response.json();
      if (data.success) {
        setToast({
          message: `📩 Ogohlantirish: "${product.name}" uchun Email/SMS xabari muvaffaqiyatli jo'natildi!`,
          type: 'info'
        });
      }
    } catch (e) {
      console.error('Remote notification send failed:', e);
    }
  };

  useEffect(() => {
    try {
      let isPermissionGranted = false;
      try {
        isPermissionGranted = 'Notification' in window && Notification.permission === 'granted';
      } catch (e) {
        // Suppress permission read error inside sandboxed iframe
      }

      if (products.length > 0 && prevProductsRef.current.length > 0) {
        products.forEach(p => {
          const prevP = prevProductsRef.current.find(item => item.id === p.id);
          const threshold = p.minLimit ?? 10;
          
          // Transition condition: quantity goes from above limit to equal/below limit
          if (p.status === 'active' && prevP && prevP.quantity > threshold && p.quantity <= threshold) {
            // 1. Browser Push Notification
            if (isPermissionGranted) {
              try {
                new Notification("⚠️ Mahsulot zaxirasi kam qoldi!", {
                  body: `"${p.name}" zaxirasi minimal limitdan (${threshold}) pastga tushdi! Hozirgi qoldiq: ${p.quantity} ${p.unit || 'ta'}.`,
                  icon: p.imageUrl || "/favicon.ico",
                  tag: `low-stock-${p.id}`,
                  requireInteraction: true
                });
              } catch (err) {
                console.error("Bildirishnoma yuborishda xato:", err);
              }
            }

            // 2. Automated SMS / Email dispatch
            sendRemoteNotification(p, p.quantity, threshold);
          }
        });
      }
    } catch (err) {
      console.error("Zaxira bildirishnomalarini tekshirishda xato:", err);
    }
    
    prevProductsRef.current = products;
  }, [products, emailEnabled, emailAddress, smsEnabled, phoneNumber]);

  // Auth states
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [authError, setAuthError] = useState<{
    code: string;
    message: string;
    title: string;
    suggestion: React.ReactNode;
  } | null>(null);

  // Progressive Web App installation prompt state & listeners
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallBtn, setShowInstallBtn] = useState(false);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: any) => {
      // Prevent browser standard installation modal
      e.preventDefault();
      // Store event context for later trigger
      setDeferredPrompt(e);
      // Display install action overlay
      setShowInstallBtn(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    // Turn off button if the user is already natively running inside installed standalone PWA
    if (window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone === true) {
      setShowInstallBtn(false);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallPWA = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    console.log(`PWA install button decision: ${outcome}`);
    setDeferredPrompt(null);
    setShowInstallBtn(false);
  };
  const [search, setSearch] = useState('');
  const [productPage, setProductPage] = useState(1);
  const [txPage, setTxPage] = useState(1);
  const ITEMS_PER_PAGE = 15;
  const TX_ITEMS_PER_PAGE = 20;

  const [sortField, setSortField] = useState<'name' | 'category' | 'quantity' | 'price' | null>(null);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [quickFilter, setQuickFilter] = useState<'all' | 'lowStock' | 'highStock' | 'withImage' | 'noBarcode'>('all');
  const [isQuickSaleMode, setIsQuickSaleMode] = useState<boolean>(() => {
    return safeStorage.getItem('is_quick_sale_mode') === 'true';
  });
  const [userRole, setUserRole] = useState<'admin' | 'user'>('admin');

  // --- Enhanced Notification Settings ---
  const [emailEnabled, setEmailEnabled] = useState<boolean>(false);
  const [emailAddress, setEmailAddress] = useState<string>('');
  const [smsEnabled, setSmsEnabled] = useState<boolean>(false);
  const [phoneNumber, setPhoneNumber] = useState<string>('');
  const [isSavingNotifications, setIsSavingNotifications] = useState<boolean>(false);

  const handleToggleQuickSaleMode = () => {
    setIsQuickSaleMode(prev => {
      const newVal = !prev;
      safeStorage.setItem('is_quick_sale_mode', String(newVal));
      return newVal;
    });
  };
  
  // Complex filter states (Turi va Narx diapazoni)
  const [turiFilter, setTuriFilter] = useState<string>('all');
  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');

  const uniqueUnits = useMemo(() => {
    const units = products
      .filter(p => p.status === 'active' && p.unit)
      .map(p => p.unit.toLowerCase().trim());
    return Array.from(new Set(units));
  }, [products]);

  const [open, setOpen] = useState(false);
  const [usdRate, setUsdRate] = useState<number>(() => {
    const saved = safeStorage.getItem('usdRate');
    return saved ? Number(saved) : 12800; // Standart kurs 12,800 UZS
  });
  const [isEditingRate, setIsEditingRate] = useState(false);
  const [tempRate, setTempRate] = useState('');
  const [isFetchingRate, setIsFetchingRate] = useState(false);
  const [rateSource, setRateSource] = useState<'api' | 'manual'>(() => {
    return (safeStorage.getItem('usdRateSource') as 'api' | 'manual') || 'api';
  });

  // --- Backup & Reminder States ---
  const [lastBackupDate, setLastBackupDate] = useState<string | null>(() => {
    return safeStorage.getItem('last_backup_date');
  });
  
  // --- Notification Prefs & Logs States ---
  const [emailEnabled, setEmailEnabled] = useState(false);
  const [emailAddress, setEmailAddress] = useState('');
  const [smsEnabled, setSmsEnabled] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [notificationLogs, setNotificationLogs] = useState<any[]>([]);
  const [isNotificationPrefsModalOpen, setIsNotificationPrefsModalOpen] = useState(false);
  const [isSavingPrefs, setIsSavingPrefs] = useState(false);
  const [notificationHistoryModalOpen, setNotificationHistoryModalOpen] = useState(false);
  const [isClearingLogs, setIsClearingLogs] = useState(false);
  const [backupIntervalDays, setBackupIntervalDays] = useState<number>(() => {
    const saved = safeStorage.getItem('backup_interval_days');
    return saved ? Number(saved) : 7; // standart: har 7 kunda
  });
  const [showBackupSuccess, setShowBackupSuccess] = useState(false);

  const needsBackupReminder = useMemo(() => {
    if (!user) return false;
    if (!lastBackupDate) return true; // Hali hech qachon zaxira olinmagan
    
    const last = new Date(lastBackupDate);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - last.getTime());
    const diffDays = diffTime / (1000 * 60 * 60 * 24);
    return diffDays >= backupIntervalDays;
  }, [user, lastBackupDate, backupIntervalDays]);

  const handleExportDatabase = () => {
    try {
      const backupData = {
        backupVersion: "1.0",
        backupDate: new Date().toISOString(),
        userEmail: user?.email || "unknown",
        products: products,
        transactions: transactions,
        settings: {
          usdRate,
          rateSource
        }
      };

      const jsonString = JSON.stringify(backupData, null, 2);
      const blob = new Blob([jsonString], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const downloadAnchor = document.createElement('a');
      downloadAnchor.href = url;
      const dateStr = new Date().toISOString().split('T')[0];
      downloadAnchor.download = `UniversalSys_Ombor_Zaxira_${dateStr}.json`;
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      document.body.removeChild(downloadAnchor);
      URL.revokeObjectURL(url);

      const nowStr = new Date().toISOString();
      setLastBackupDate(nowStr);
      safeStorage.setItem('last_backup_date', nowStr);
      
    // Muvaffaqiyatli xabarni ko'rsatish
      setShowBackupSuccess(true);
      setTimeout(() => setShowBackupSuccess(false), 4500);
    } catch (err) {
      console.error("Zaxira nusxa yaratishda xato yuz berdi:", err);
    }
  };

  const handleExportToExcel = () => {
    // Generate a CSV content that opens perfectly in Excel with BOM (UTF-8)
    const headers = [
      "Mahsulot Nomi",
      "Kategoriya",
      "Subkategoriya",
      "Qoldiq",
      "O'lchov Birligi",
      "Narxi (So'm)",
      "Narxi (Dollar)",
      "Jami Qiymati (So'm)",
      "Jami Qiymati (Dollar)",
      "Shtrixkod",
      "Rangi"
    ];

    const rows = filtered.map(p => {
      const priceSoom = p.price || 0;
      const priceUsd = Number((priceSoom / usdRate).toFixed(2));
      const totalSoom = priceSoom * p.quantity;
      const totalUsd = Number((totalSoom / usdRate).toFixed(2));
      
      return [
        `"${p.name.replace(/"/g, '""')}"`,
        `"${p.category || ''}"`,
        `"${p.subcategory || ''}"`,
        p.quantity,
        `"${p.unit || ''}"`,
        priceSoom,
        priceUsd,
        totalSoom,
        totalUsd,
        `"${p.barcode || ''}"`,
        `"${p.color || ''}"`
      ];
    });

    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    const dateStr = new Date().toISOString().split('T')[0];
    const categoryName = active === 'all' || active === 'dashboard' ? 'barchasi' : active;
    link.setAttribute("download", `Ombor_Mahsulotlar_${categoryName}_${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleUpdateUsdRate = (rate: number, source: 'api' | 'manual' = 'manual') => {
    setUsdRate(rate);
    safeStorage.setItem('usdRate', String(rate));
    setRateSource(source);
    safeStorage.setItem('usdRateSource', source);
    if (user) {
      updateUsdRateInDb(user.uid, rate, source);
    }
  };

  const fetchLiveUsdRate = async (force: boolean = false) => {
    const savedSource = safeStorage.getItem('usdRateSource') || rateSource;
    if (savedSource === 'manual' && !force) {
      // Do not overwrite manual rate on startup
      return;
    }
    setIsFetchingRate(true);
    try {
      const res = await fetch('/api/usd-rate');
      if (!res.ok) throw new Error("Tarmoq xatosi");
      const data = await res.json();
      if (data && data.rate) {
        handleUpdateUsdRate(data.rate, 'api');
      }
    } catch (err) {
      console.error("Valyuta kursini avtomatik yuklashda xato:", err);
    } finally {
      setIsFetchingRate(false);
    }
  };

  useEffect(() => {
    // Har gal ilova yoqilganda eng yangi rasmiy kursni olishga harakat qilamiz (agar 'manual' bo'lmasa)
    fetchLiveUsdRate(false);
  }, []);
  const [actionModal, setActionModal] = useState<{ open: boolean, product: any, type: string, defaultQty?: number }>({ open: false, product: null, type: 'chiqim' });
  const [detailsProduct, setDetailsProduct] = useState<Product | null>(null);
  const [selectedReceiptTx, setSelectedReceiptTx] = useState<any | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [subFilter, setSubFilter] = useState('');

  useEffect(() => {
    setProductPage(1);
  }, [active, subFilter, search, quickFilter, turiFilter, minPrice, maxPrice]);

  useEffect(() => {
    setTxPage(1);
  }, [subFilter]);
  const toggleSort = (field: 'name' | 'category' | 'quantity' | 'price') => {
    if (sortField === field) {
      if (sortOrder === 'asc') {
        setSortOrder('desc');
      } else {
        setSortField(null);
      }
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerCallback, setScannerCallback] = useState<((code: string) => void) | null>(null);
  const [prefilledBarcode, setPrefilledBarcode] = useState('');
  const [scannedHardwareModal, setScannedHardwareModal] = useState<{
    open: boolean;
    barcode: string;
    product: Product | null;
  } | null>(null);
  const [confirmModal, setConfirmModal] = useState<{
    open: boolean;
    title: string;
    message: string;
    actionLabel?: string;
    onConfirm: () => void;
  } | null>(null);

  const barcodeBuffer = React.useRef<string>('');
  const lastKeyTime = React.useRef<number>(0);

  // Play a beautiful arcade high-pitch beep for successful matches
  function playSuccessfulBeep() {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      
      // Fast high tone sequence for delight
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1200, ctx.currentTime);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.1);
    } catch (err) {
      console.warn("Audio Context beep failed:", err);
    }
  }

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (!isScannerConnected) {
        return;
      }

      // Avoid firing modifier keys
      if (e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta') {
        return;
      }

      const now = Date.now();
      const delay = now - lastKeyTime.current;
      lastKeyTime.current = now;

      const activeEl = document.activeElement;
      const isInputFocused = activeEl && (
        activeEl.tagName === 'INPUT' || 
        activeEl.tagName === 'TEXTAREA' ||
        activeEl.getAttribute('contenteditable') === 'true'
      );

      // Submit barcode once Enter is clicked
      if (e.key === 'Enter') {
        const candidate = barcodeBuffer.current.trim();
        barcodeBuffer.current = ''; // Reset immediately
        
        // Barcode is normally alphanumeric, length 4-18, typed rapidly
        if (candidate.length >= 4) {
          // If typed inside input, make sure it came in typed fast (hardware scanner speed check)
          // index of typings < 60ms delay. If not focused, accept any speed (headless scanning).
          if (!isInputFocused || delay < 60) {
            e.preventDefault();
            e.stopPropagation();

            playSuccessfulBeep();

            // Match active (non-deleted) product
            const matched = products.find(p => p.barcode === candidate && p.status === 'active');
            if (matched) {
              if (isQuickSaleMode) {
                if (matched.quantity < 1) {
                  alert("Omborda yetarli mahsulot yo'q!");
                } else {
                  handleAction(matched, 'chiqim', 1, matched.price || 0, 0);
                }
              } else {
                setScannedHardwareModal({
                  open: true,
                  barcode: candidate,
                  product: matched
                });
              }
            } else {
              // Automatically open add product modal if not found
              if (userRole !== 'admin') {
                alert("Skanerlangan shtrix-kodga mos mahsulot topilmadi! Yangi mahsulot qo'shish faqat Boshqaruvchi (Admin)lar uchun ruxsat etilgan.");
              } else {
                setPrefilledBarcode(candidate);
                setOpen(true);
              }
            }
          }
        }
        return;
      }

      // Buffer characters
      if (e.key.length === 1) {
        if (isInputFocused && delay > 80) {
          // Human is manually entering letters inside an input box, start over
          barcodeBuffer.current = e.key;
        } else {
          // Rapid input from hardware scanner or headless screen scanning
          barcodeBuffer.current += e.key;
        }
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown, true);
    return () => {
      window.removeEventListener('keydown', handleGlobalKeyDown, true);
    };
  }, [products, isQuickSaleMode]);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, u => {
      setUser(u);
      setLoading(false);
    });
    return unsubAuth;
  }, []);

  useEffect(() => {
    if (!user) {
      setProducts([]);
      setTransactions([]);
      return;
    }
    const unsubProducts = subscribeToProducts(user.uid, setProducts);
    const unsubTransactions = subscribeToTransactions(user.uid, setTransactions);
    const unsubUserSettings = subscribeToUserSettings(user.uid, (settings) => {
      if (settings) {
        if (settings.usdRate) {
          setUsdRate(settings.usdRate);
          if (settings.usdRateSource) {
            setRateSource(settings.usdRateSource);
          }
        }
        if (settings.role) {
          setUserRole(settings.role);
        } else {
          setUserRole('admin');
          updateUserRoleInDb(user.uid, 'admin');
        }
        if (settings.notificationPrefs) {
          setEmailEnabled(!!settings.notificationPrefs.emailEnabled);
          setEmailAddress(settings.notificationPrefs.emailAddress || '');
          setSmsEnabled(!!settings.notificationPrefs.smsEnabled);
          setPhoneNumber(settings.notificationPrefs.phoneNumber || '');
        }
      } else {
        setUserRole('admin');
      }
    });

    return () => {
        unsubProducts();
        unsubTransactions();
        unsubUserSettings();
    };
  }, [user]);

  const filtered = useMemo(() => {
    let list = products;
    if (active === 'trash') {
        list = list.filter(p => p.status === 'deleted');
        if (subFilter) list = list.filter(p => p.category === subFilter);
    }
    else if (active !== 'dashboard') {
        if (active === 'furniture') {
            list = list.filter(p => (p.category === 'furniture' || p.category === 'fabric') && p.status === 'active');
        } else {
            list = list.filter(p => p.category === active && p.status === 'active');
        }
        if (subFilter) {
            if (subFilter === 'matolar') {
                list = list.filter(p => p.category === 'fabric' || p.subcategory === 'matolar');
            } else {
                list = list.filter(p => p.subcategory === subFilter);
            }
        }
    }
    else list = list.filter(p => p.status === 'active');
    
    // Search query filter
    list = list.filter(p => p.name.toLowerCase().includes(search.toLowerCase()) || (p.barcode && p.barcode.includes(search)));

    // Complex Filters (Turi & Narx diapazoni)
    if (turiFilter && turiFilter !== 'all') {
        list = list.filter(p => p.unit && p.unit.toLowerCase().trim() === turiFilter.toLowerCase().trim());
    }
    if (minPrice !== '') {
        list = list.filter(p => p.price !== undefined && p.price >= Number(minPrice));
    }
    if (maxPrice !== '') {
        list = list.filter(p => p.price !== undefined && p.price <= Number(maxPrice));
    }

    // Quick filter check
    if (quickFilter === 'lowStock') {
        list = list.filter(p => p.quantity <= (p.minLimit ?? 10));
    } else if (quickFilter === 'highStock') {
        list = list.filter(p => p.quantity > (p.minLimit ?? 10));
    } else if (quickFilter === 'withImage') {
        list = list.filter(p => !!p.imageUrl);
    } else if (quickFilter === 'noBarcode') {
        list = list.filter(p => !p.barcode);
    }

    // Sort order
    if (sortField) {
        list = [...list].sort((a, b) => {
            let valA: any = '';
            let valB: any = '';

            if (sortField === 'name') {
                valA = a.name.toLowerCase();
                valB = b.name.toLowerCase();
            } else if (sortField === 'category') {
                valA = (a.category || '').toLowerCase() + (a.subcategory || '').toLowerCase();
                valB = (b.category || '').toLowerCase() + (b.subcategory || '').toLowerCase();
            } else if (sortField === 'quantity') {
                valA = a.quantity || 0;
                valB = b.quantity || 0;
            } else if (sortField === 'price') {
                valA = a.price || 0;
                valB = b.price || 0;
            }

            if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
            if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
            return 0;
        });
    }

    return list;
  }, [products, active, search, subFilter, quickFilter, sortField, sortOrder, turiFilter, minPrice, maxPrice]);

  const filteredTransactions = useMemo(() => {
    const activeProductIds = new Set(
      products.filter(p => p.status === 'active').map(p => p.id)
    );
    let list = transactions.filter(t => t.productId && activeProductIds.has(t.productId));
    if (subFilter) {
      list = list.filter(t => t.productCategory === subFilter);
    }
    return list;
  }, [transactions, products, subFilter]);

  const paginatedProducts = useMemo(() => {
    const startIndex = (productPage - 1) * ITEMS_PER_PAGE;
    return filtered.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filtered, productPage, ITEMS_PER_PAGE]);

  const totalProductPages = useMemo(() => {
    return Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  }, [filtered, ITEMS_PER_PAGE]);

  const paginatedTransactions = useMemo(() => {
    const startIndex = (txPage - 1) * TX_ITEMS_PER_PAGE;
    return filteredTransactions.slice(startIndex, startIndex + TX_ITEMS_PER_PAGE);
  }, [filteredTransactions, txPage, TX_ITEMS_PER_PAGE]);

  const totalTxPages = useMemo(() => {
    return Math.max(1, Math.ceil(filteredTransactions.length / TX_ITEMS_PER_PAGE));
  }, [filteredTransactions, TX_ITEMS_PER_PAGE]);

  const stats = useMemo(() => {
    // Dynamic stats: if active tab is a specific category, calculate stats based on that category items
    // If active tab is 'dashboard' or 'all', calculate overall active warehouse stats
    let list = products.filter(p => p.status === 'active');
    
    if (active !== 'dashboard' && active !== 'trash' && active !== 'all') {
      if (active === 'furniture') {
        list = list.filter(p => p.category === 'furniture' || p.category === 'fabric');
      } else {
        list = list.filter(p => p.category === active);
      }
      if (subFilter) {
        list = list.filter(p => p.category === subFilter || p.subcategory === subFilter);
      }
    } else if (active === 'trash') {
      list = products.filter(p => p.status === 'deleted');
    }

    const activeProductIds = new Set(list.map(p => p.id));

    // Get client's local timezone date string (YYYY-MM-DD)
    const getLocalDateStr = (d: Date) => {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const r = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${r}`;
    };
    
    const todayStr = getLocalDateStr(new Date());

    // Filter incoming and outgoing transactions of today
    const todaysTx = transactions.filter(t => {
      if (!t.productId || !activeProductIds.has(t.productId)) return false;
      
      let txDateStr = '';
      if (t.createdAt) {
        let d: Date;
        if (typeof t.createdAt.toDate === 'function') {
          d = t.createdAt.toDate();
        } else if (t.createdAt.seconds) {
          d = new Date(t.createdAt.seconds * 1000);
        } else if (t.createdAt instanceof Date) {
          d = t.createdAt;
        } else {
          d = new Date(t.createdAt);
        }
        txDateStr = getLocalDateStr(d);
      } else {
        // If createdAt is null (hasPendingWrites or newly added in local queue), it is from today
        txDateStr = todayStr;
      }
      
      return txDateStr === todayStr;
    });

    return {
      count: list.length,
      sum: list.reduce((total, item) => total + (Number(item.price || 0) * Number(item.quantity || 0)), 0),
      low: list.filter(p => p.quantity <= (p.minLimit ?? 10)).length,
      trash: products.filter(p => p.status === 'deleted').length,
      todayKirim: todaysTx.filter(t => t.type === 'kirim').reduce((a, b) => a + (Number(b.totalAmount) || 0), 0),
      todayChiqim: todaysTx.filter(t => t.type === 'chiqim').reduce((a, b) => a + (Number(b.totalAmount) || 0), 0)
    };
  }, [products, transactions, active, subFilter]);

  const lowStockProducts = useMemo(() => {
    return products.filter(p => p.status === 'active' && p.quantity <= (p.minLimit ?? 10));
  }, [products]);

  const monthlyChartData = useMemo(() => {
    const activeProductIds = new Set(
      products.filter(p => p.status === 'active').map(p => p.id)
    );
    const currentYear = new Date().getFullYear();
    const monthsUz = [
      "Yanvar", "Fevral", "Mart", "Aprel", "May", "Iyun", 
      "Iyul", "Avgust", "Sentabr", "Oktabr", "Noyabr", "Dekabr"
    ];

    const monthlySummary = monthsUz.map((month, idx) => ({
      month,
      monthIndex: idx,
      kirim: 0,
      chiqim: 0
    }));

    transactions.forEach(tx => {
      if (!tx.createdAt) return;
      if (!tx.productId || !activeProductIds.has(tx.productId)) return;
      
      let txDate: Date | null = null;
      if (typeof tx.createdAt.toDate === 'function') {
        txDate = tx.createdAt.toDate();
      } else if (tx.createdAt instanceof Date) {
        txDate = tx.createdAt;
      } else if (typeof tx.createdAt === 'string') {
        txDate = new Date(tx.createdAt);
      } else if (tx.createdAt.seconds) {
        txDate = new Date(tx.createdAt.seconds * 1000);
      }

      if (txDate && txDate.getFullYear() === currentYear) {
        const monthIdx = txDate.getMonth();
        const amount = Number(tx.totalAmount) || (Number(tx.quantity) * Number(tx.price)) || 0;
        
        if (tx.type === 'kirim') {
          monthlySummary[monthIdx].kirim += amount;
        } else if (tx.type === 'chiqim') {
          monthlySummary[monthIdx].chiqim += amount;
        }
      }
    });

    return monthlySummary;
  }, [transactions, products]);

  const categoriesValueData = useMemo(() => {
    const data = CATEGORIES.map(cat => {
      const worth = products
        .filter(p => p.status === 'active' && p.category === cat.id)
        .reduce((sum, p) => sum + ((Number(p.quantity) || 0) * (Number(p.price) || 0)), 0);
      return {
        id: cat.id,
        name: cat.name,
        value: worth,
        color: cat.color
      };
    });
    return data.sort((a, b) => b.value - a.value);
  }, [products]);

  const topProductsData = useMemo(() => {
    try {
      if (!Array.isArray(transactions)) return [];
      const salesTx = transactions.filter(tx => tx && tx.type === 'chiqim');
      const groups: Record<string, {
        productId: string;
        productName: string;
        totalQty: number;
        totalRevenue: number;
        category: string;
      }> = {};

      salesTx.forEach(tx => {
        if (!tx) return;
        const key = tx.productId || tx.productName || 'unknown';
        if (!groups[key]) {
          groups[key] = {
            productId: tx.productId || '',
            productName: tx.productName || "Noma'lum",
            totalQty: 0,
            totalRevenue: 0,
            category: tx.productCategory || 'other'
          };
        }
        groups[key].totalQty += Number(tx.quantity) || 0;
        groups[key].totalRevenue += Number(tx.totalAmount) || 0;
      });

      const list = Object.values(groups).map(item => {
        const originalProduct = Array.isArray(products) ? products.find(p => p && p.id === item.productId) : null;
        return {
          ...item,
          barcode: originalProduct?.barcode || '',
          imageUrl: originalProduct?.imageUrl || '',
          unit: originalProduct?.unit || 'dona',
          price: originalProduct?.price || 0,
        };
      });

      return list.sort((a, b) => b.totalQty - a.totalQty).slice(0, 5);
    } catch (e) {
      console.error("Error computing topProductsData:", e);
      return [];
    }
  }, [transactions, products]);

  const topCategoriesBySalesData = useMemo(() => {
    try {
      if (!Array.isArray(transactions)) return [];
      const salesTx = transactions.filter(tx => tx && tx.type === 'chiqim');
      const groups: Record<string, number> = {};
      salesTx.forEach(tx => {
        if (!tx) return;
        const catId = tx.productCategory || 'other';
        groups[catId] = (groups[catId] || 0) + (Number(tx.totalAmount) || 0);
      });

      const list = CATEGORIES.map(cat => {
        const revenue = groups[cat.id] || 0;
        return {
          id: cat.id,
          name: cat.name,
          revenue,
          color: cat.color,
          icon: cat.icon
        };
      });

      return list.sort((a, b) => b.revenue - a.revenue);
    } catch (e) {
      console.error("Error computing topCategoriesBySalesData:", e);
      return [];
    }
  }, [transactions]);

  const handleDownloadPdf = () => {
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const currentYear = new Date().getFullYear();
      
      // 1. Core Header Indigo Banner
      doc.setFillColor(79, 70, 229); // Indigo-600 color
      doc.rect(15, 15, 180, 28, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(15);
      doc.text("UNIVERSAL OMBOR NAZORATI", 22, 24);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(220, 220, 255);
      doc.text("Yillik oylik kirim-chiqim hisoboti va moliyaviy tahlili", 22, 30);
      doc.text(`Hisobot yili: ${currentYear} | Tizim versiyasi: v1.3`, 22, 36);

      // 2. Metadata Gray Box below
      doc.setFillColor(249, 250, 251);
      doc.setDrawColor(243, 244, 246);
      doc.rect(15, 48, 180, 25, 'FD');

      // Metadata labels
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(107, 114, 128);
      doc.text("XODIM:", 20, 54);
      doc.text("SANASI:", 20, 61);
      doc.text("VALYUTA KURSI:", 20, 68);

      doc.setFont("helvetica", "normal");
      doc.setTextColor(31, 41, 55);
      doc.text(user?.displayName || "Tizim foydalanuvchisi (Mehmon)", 48, 54);
      doc.text(`${new Date().toLocaleDateString('uz-UZ')} ${new Date().toLocaleTimeString('uz-UZ')}`, 48, 61);
      doc.text(`1 USD = ${usdRate.toLocaleString()} UZS`, 48, 68);

      const totalKirim = monthlyChartData.reduce((acc, curr) => acc + curr.kirim, 0);
      const totalChiqim = monthlyChartData.reduce((acc, curr) => acc + curr.chiqim, 0);
      const balance = totalKirim - totalChiqim;

      // Meta Stats on right side
      doc.setFont("helvetica", "bold");
      doc.setTextColor(107, 114, 128);
      doc.text("KO'RSATKICH:", 115, 54);
      doc.text("KIRIM:", 115, 61);
      doc.text("CHIQIM / BALANS:", 115, 68);

      doc.setFont("helvetica", "bold");
      doc.setTextColor(16, 185, 129); // green
      doc.text(`${totalKirim.toLocaleString()} UZS`, 150, 61);
      doc.setTextColor(balance >= 0 ? 79 : 239, balance >= 0 ? 70 : 68, balance >= 0 ? 229 : 68);
      doc.text(`${balance.toLocaleString()} UZS`, 150, 68);

      // 3. Table Header section
      doc.setFillColor(31, 41, 55); // Dark Slate Grey-800
      doc.rect(15, 78, 180, 8, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.text("T/r", 18, 83);
      doc.text("Oy nomi", 30, 83);
      doc.text("Kirim summasi (UZS)", 55, 83);
      doc.text("Chiqim summasi (UZS)", 95, 83);
      doc.text("Sof Balans (UZS)", 135, 83);
      doc.text("Balans (USD)", 172, 83);

      let yRow = 92;
      monthlyChartData.forEach((m, idx) => {
        // Zebra striping
        if (idx % 2 === 1) {
          doc.setFillColor(249, 250, 251);
          doc.rect(15, yRow - 5, 180, 8, 'F');
        }

        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(107, 114, 128);
        doc.text((idx + 1).toString(), 18, yRow);

        doc.setFont("helvetica", "bold");
        doc.setTextColor(31, 41, 55);
        doc.text(m.month, 30, yRow);

        doc.setFont("helvetica", "normal");
        doc.text(m.kirim.toLocaleString(), 55, yRow);
        doc.text(m.chiqim.toLocaleString(), 95, yRow);

        const rowBal = m.kirim - m.chiqim;
        if (rowBal > 0) {
          doc.setTextColor(16, 185, 129); // Green
        } else if (rowBal < 0) {
          doc.setTextColor(239, 68, 68); // Red
        } else {
          doc.setTextColor(156, 163, 175);
        }
        doc.setFont("helvetica", "bold");
        doc.text((rowBal > 0 ? "+" : "") + rowBal.toLocaleString(), 135, yRow);

        const rowBalUSD = rowBal / usdRate;
        doc.text((rowBalUSD > 0 ? "+" : "") + rowBalUSD.toFixed(1) + " $", 172, yRow);

        // Grid separator line
        doc.setDrawColor(243, 244, 246);
        doc.line(15, yRow + 3, 195, yRow + 3);

        yRow += 8;
      });

      // 4. Grand Totals Summary Row at the bottom
      doc.setDrawColor(156, 163, 175);
      doc.setLineWidth(0.3);
      doc.line(15, yRow - 5, 195, yRow - 5);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(17, 24, 39);
      doc.text("Yillik Jami:", 30, yRow);
      doc.text(totalKirim.toLocaleString(), 55, yRow);
      doc.text(totalChiqim.toLocaleString(), 95, yRow);

      if (balance > 0) {
        doc.setTextColor(16, 185, 129);
      } else if (balance < 0) {
        doc.setTextColor(239, 68, 68);
      } else {
        doc.setTextColor(31, 41, 55);
      }
      doc.text((balance > 0 ? "+" : "") + balance.toLocaleString(), 135, yRow);
      doc.text((balance > 0 ? "+" : "") + (balance / usdRate).toFixed(1) + " $", 172, yRow);

      // Sign-off section
      const signY = yRow + 18;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(107, 114, 128);
      doc.text("Mas'ul rahbar imzosi: _____________________", 20, signY);
      doc.text("M.O' (Muhr o'rni)", 150, signY);

      doc.setFontSize(7.5);
      doc.setTextColor(156, 163, 175);
      doc.text("Ushbu ma'lumotlar 'Universal Ombor Nazorati' bulutli tizimidan olingan bo'lib, rasmiy hisobga o'tadi.", 15, signY + 12);

      // Bottom blue/indigo brand ribbon
      doc.setFillColor(79, 70, 229);
      doc.rect(15, 280, 180, 4, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFontSize(7);
      doc.text(`Tizimdan yaratilgan sana: ${new Date().toLocaleString('uz-UZ')} | Barcha huquqlar himoyalangan.`, 55, 283);

      doc.save(`Ombor_Nazorati_Oylik_Hisobot_${currentYear}.pdf`);
    } catch (error) {
      console.error("PDF yaratishda xatolik:", error);
      alert("PDF hisobotini yuklab olishda xatolik yuz berdi!");
    }
  };

  const handleAction = async (product: any, type: string, qty: number, price: number, discount: number) => {
    try {
      const loggedTx = await recordSaleOrStock(product.id, product.name, product.category, type as any, qty, price, discount);
      if (loggedTx && type === 'chiqim') {
        setSelectedReceiptTx(loggedTx);
      }
    } catch (e: any) {
      console.error("Tranzaksiyani yozishda xato:", e);
    }
  };

  const handleDelete = async (id: string) => {
    if (!user) {
      alert("Iltimos, avval Google orqali tizimga kiring!");
      return;
    }
    if (userRole !== 'admin') {
      alert("Kechirasiz, mahsulotni o'chirish uchun sizda 'Boshqaruvchi' (Admin) huquqi bo'lishi kerak!");
      return;
    }
    setConfirmModal({
      open: true,
      title: "Savatga tashlash",
      message: "Haqiqatdan ham ushbu mahsulotni savatga tashlamoqchimisiz?",
      actionLabel: "Savatga o'tkazish",
      onConfirm: async () => {
        try {
          await updateProductStatus(id, 'deleted');
        } catch (e: any) {
          alert("O'chirishda xatolik yuz berdi: " + e.message);
        } finally {
          setConfirmModal(null);
        }
      }
    });
  };

  const handlePermanentDelete = async (id: string) => {
    if (!user) {
      alert("Iltimos, avval Google orqali tizimga kiring!");
      return;
    }
    if (userRole !== 'admin') {
      alert("Kechirasiz, mahsulotni butunlay o'chirish uchun sizda 'Boshqaruvchi' (Admin) huquqi bo'lishi kerak!");
      return;
    }
    setConfirmModal({
      open: true,
      title: "Butunlay o'chirish",
      message: "Rostdan ham ushbu mahsulotni tizimdan BUTUNLAY o'chirasizmi? Savatdan o'chirilgach, uni qaytarib bo'lmaydi!",
      actionLabel: "Butunlay o'chirish",
      onConfirm: async () => {
        try {
          await deleteProductPermanently(id);
        } catch (e: any) {
          alert("Butunlay o'chirishda xatolik yuz berdi: " + e.message);
        } finally {
          setConfirmModal(null);
        }
      }
    });
  };

  const handleDeleteTransaction = async (id: string) => {
    if (!user) {
      alert("Iltimos, avval Google orqali tizimga kiring!");
      return;
    }
    if (userRole !== 'admin') {
      alert("Kechirasiz, tranzaksiya yozuvlarini o'chirish uchun sizda 'Boshqaruvchi' (Admin) huquqi bo'lishi kerak!");
      return;
    }
    setConfirmModal({
      open: true,
      title: "Harakatni o'chirish",
      message: "Ushbu tarixiy amal yozuvini rostdan ham o'chirmoqchimisiz?",
      actionLabel: "O'chirish",
      onConfirm: async () => {
        try {
          await deleteTransaction(id);
        } catch (e: any) {
          alert("O'chirishda xatolik yuz berdi: " + e.message);
        } finally {
          setConfirmModal(null);
        }
      }
    });
  };

  const handleClearAllTransactions = async () => {
    if (!user) {
      alert("Iltimos, avval Google orqali tizimga kiring!");
      return;
    }
    if (userRole !== 'admin') {
      alert("Kechirasiz, tarixni tozalash uchun sizda 'Boshqaruvchi' (Admin) huquqi bo'lishi kerak!");
      return;
    }
    if (filteredTransactions.length === 0) {
      alert("Tarixda o'chirish uchun hech qanday yozuv yo'q!");
      return;
    }
    setConfirmModal({
      open: true,
      title: "Tarixni tozalash",
      message: `Rostdan ham barcha ${filteredTransactions.length} ta saralangan tarixiy yozuvlarni butunlay o'chirmaqchimisiz?`,
      actionLabel: "Tozalash",
      onConfirm: async () => {
        try {
          await clearAllTransactions(filteredTransactions);
        } catch (e: any) {
          alert("Tozalashda xatolik yuz berdi: " + e.message);
        } finally {
          setConfirmModal(null);
        }
      }
    });
  };

  const handleAddProduct = async (p: any) => {
    await addProduct(p);
  };

  const handleToggleRole = async () => {
    if (!user) return;
    const newRole = userRole === 'admin' ? 'user' : 'admin';
    setUserRole(newRole);
    await updateUserRoleInDb(user.uid, newRole);
  };

  const handleGoogleSignIn = async () => {
    if (isAuthenticating) return;
    setIsAuthenticating(true);
    setAuthError(null);

    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
    } catch (error: any) {
      console.warn("Google authentication error occurred:", error);
      
      let title = "Tizimga Kirishda Xatolik";
      let suggestion: React.ReactNode = "Kutilmagan xatolik yuz berdi. Iltimos, reklama to'suvchi (AdBlock) dasturlarni tekshirib ko'ring yoki sahifani yangilab qayta harakat qiling.";
      
      const errorCode = error.code || "";
      if (errorCode === 'auth/cancelled-popup-request') {
        title = "Kirish Oynasi Bekor Qilindi";
        suggestion = "Bir vaqtning o'zida bir nechta kirish oynasi ochilishi natijasida avvalgisi bekor qilindi. Iltimos bir soniya kutib, faqat bitta tugmani bosib kiring.";
      } else if (errorCode === 'auth/popup-blocked') {
        title = "Oyna Bloklandi (Popup Blocked)";
        suggestion = "Siz ishlatayotgan brauzer yangi oyna ochilishini (popup) blokladi. Brauzer manzillar qatoridagi ruxsatnomalardan pop-up ochilishiga ruxsat bering va qayta urinib ko'ring.";
      } else if (errorCode === 'auth/popup-closed-by-user') {
        title = "Kirish Bekor Qilindi";
        suggestion = "Siz Google hisoblar ro'yxatidan birortasini tanlamasdan kirish darchasini yopdingiz. Iltimos qaytadan kirish tugmasini bosing.";
      } else if (errorCode === 'auth/network-request-failed') {
        title = "Internet Aloqasi Yo'q";
        suggestion = "Internet ulanishida muammo aniqlandi. Tarmoqni tekshirib qayta urinib ko'ring.";
      } else if (errorCode === 'auth/unauthorized-domain' || String(error.message || "").includes('unauthorized-domain')) {
        title = "Domen Ruxsat Etilmagan (Unauthorized)";
        suggestion = (
          <div className="space-y-4">
            <p className="font-bold text-slate-800 text-xs">
              Bu domen (<span className="text-red-500 font-mono underline select-all">{window.location.hostname}</span>) Firebase Auth tizimingizda oq ro'yxatga (Authorized domains) qo'shilmagan.
            </p>
            <div className="p-3 bg-white/80 border border-slate-100 rounded-2xl text-[11px] text-slate-700 leading-relaxed font-normal space-y-1.5">
              <p className="font-bold text-slate-950 mb-1">Buni tuzatish juda oson:</p>
              <ol className="list-decimal list-inside space-y-1 font-sans">
                <li className="pl-1">
                  <a 
                    href="https://console.firebase.google.com/project/asl-textil-ishch/authentication/providers" 
                    target="_blank" 
                    rel="noreferrer" 
                    className="text-blue-600 hover:underline inline-flex items-center gap-0.5 font-bold"
                  >
                    Firebase Console paneliga o'ting ↗
                  </a>
                </li>
                <li className="pl-1">Menyudan <span className="font-black">Authentication</span> bo'limiga kiring.</li>
                <li className="pl-1"><span className="font-black">Settings</span> tabiga o'tib, chapdan <span className="font-black">Authorized domains</span> bo'limini bosing.</li>
                <li className="pl-1"><span className="font-black">Add domain</span> tugmasini bosing va <span className="font-mono bg-amber-100 px-1 py-0.5 rounded text-red-700 font-bold select-all">{window.location.hostname}</span> dumingizni qo'shib qo'ying.</li>
                <li className="pl-1">Domen saqlangach, ushbu sahifani yangilang va qaytadan kiring!</li>
              </ol>
            </div>
          </div>
        );
      }

      setAuthError({
        code: errorCode,
        message: error.message || "Unknown error occurred",
        title,
        suggestion
      });
    } finally {
      setIsAuthenticating(false);
    }
  };

  if (loading) return <div className="h-screen flex items-center justify-center bg-white dark:bg-slate-950"><Loader2 className="animate-spin text-black dark:text-slate-100" size={40} /></div>;

  return (
    <div className="flex h-screen bg-[#FBFBFB] dark:bg-slate-950 text-[#1A1A1A] dark:text-[#E2E8F0] font-sans overflow-hidden transition-colors duration-300">
      <Sidebar 
        active={active} 
        set={(id: string) => { setActive(id); setSubFilter(''); }} 
        user={user} 
        mobileOpen={mobileMenuOpen} 
        onMobileClose={() => setMobileMenuOpen(false)} 
        onInstall={handleInstallPWA}
        showInstall={showInstallBtn}
        userRole={userRole}
        onToggleRole={handleToggleRole}
      />
      
      <main className="flex-1 flex flex-col overflow-hidden">
        <Header 
          title={active === 'dashboard' ? 'Dashbord' : active === 'trash' ? 'Savat' : CATEGORIES.find(c => c.id === active)?.name || active} 
          onAdd={() => {
            if (userRole !== 'admin') {
              alert("Kechirasiz, yangi mahsulot qo'shish faqat Boshqaruvchi (Admin)lar uchun ruxsat etilgan!");
              return;
            }
            setOpen(true);
          }} 
          user={user} 
          onToggleMenu={() => setMobileMenuOpen(true)}
          onLogin={handleGoogleSignIn}
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode(!darkMode)}
          isScannerConnected={isScannerConnected}
          onToggleScanner={handleToggleScanner}
          onScanClick={() => setScannerOpen(true)}
        />
        
        <div className="flex-1 overflow-y-auto p-4 md:p-10 space-y-10">
          {!user && (
            <motion.div 
              initial={{ opacity: 0, y: -20 }} 
              animate={{ opacity: 1, y: 0 }} 
              className="p-8 md:p-10 bg-slate-900 border border-slate-800 text-white rounded-[3rem] shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/10 rounded-full blur-[100px] pointer-events-none" />
              <div className="absolute bottom-0 left-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-[100px] pointer-events-none" />

              <div className="relative z-10 flex flex-col lg:flex-row items-stretch justify-between gap-10">
                <div className="space-y-6 flex-1">
                  <div className="flex items-center gap-2 bg-gradient-to-r from-blue-500/25 to-indigo-500/5 border border-indigo-500/30 w-max px-4 py-1.5 rounded-full">
                    <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
                    <span className="text-[10px] uppercase tracking-widest font-extrabold text-blue-300">Premium Sistema v2.4</span>
                  </div>
                  
                  <div className="space-y-3">
                    <h3 className="text-3xl md:text-4xl font-black tracking-tight leading-none bg-gradient-to-r from-white via-slate-100 to-indigo-200 bg-clip-text text-transparent">
                      Universal Ombor Tizimi
                    </h3>
                    <p className="text-sm font-medium text-slate-300 max-w-xl leading-relaxed">
                      Zaxiralarni oson boshqarish, real-vaqtda kirim/chiqimlarni hisobga olish va aqlli AI ovozli yordamchi orqali tezkor operatsiyalarni hisoblash uchun tizimga Google orqali kiring.
                    </p>
                  </div>

                  {/* High-end Bento benefits section */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-lg">
                    <div className="flex items-start gap-3 p-3.5 bg-slate-950/40 rounded-2xl border border-slate-800">
                      <div className="p-2 bg-blue-500/10 text-blue-400 rounded-xl">
                        <Sparkles size={16} />
                      </div>
                      <div>
                        <p className="text-xs font-black text-slate-200">Aqlli AI Boshqaruv</p>
                        <p className="text-[11px] font-medium text-slate-400">Ovoz orqali tovar qo'shing va soting</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3 p-3.5 bg-slate-950/40 rounded-2xl border border-slate-800">
                      <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-xl">
                        <Box size={16} />
                      </div>
                      <div>
                        <p className="text-xs font-black text-slate-200">Shtrixkod Skaneri</p>
                        <p className="text-[11px] font-medium text-slate-400">QR kod va barcodlarni oson o'qish</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col justify-center items-center lg:items-end gap-6 shrink-0 lg:w-72">
                  <button 
                    onClick={handleGoogleSignIn} 
                    disabled={isAuthenticating}
                    className={`w-full group px-8 py-5 bg-white text-slate-950 rounded-[1.75rem] font-black text-sm uppercase tracking-wider active:scale-95 transition-all shadow-xl hover:shadow-2xl hover:bg-slate-50 flex items-center justify-center gap-3 border border-slate-100 min-h-[64px] cursor-pointer ${isAuthenticating ? 'opacity-50 cursor-not-allowed' : 'hover:-translate-y-0.5'}`}
                  >
                    {isAuthenticating ? (
                      <>
                        <Loader2 className="animate-spin text-slate-950" size={20} />
                        <span>KIRILMOQDA...</span>
                      </>
                    ) : (
                      <>
                        <svg className="w-5 h-5 flex-shrink-0 transition-transform group-hover:scale-110" viewBox="0 0 24 24" fill="none">
                          <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                          <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                          <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05" />
                          <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335" />
                        </svg>
                        <span>Google orqali kirish</span>
                      </>
                    )}
                  </button>

                  {/* DOMAIN AUTHORIZATION GUIDE DRAWER EXPLAINER FOR USER EXTREMELY HELPFUL ON PUBLIC HOSTS */}
                  <div className="w-full p-4 bg-slate-950/60 border border-slate-800 rounded-2xl text-center md:text-left space-y-2">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold text-amber-400 font-mono">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-bounce" />
                      Netlify/Internet uchun qo'llanma
                    </div>
                    <p className="text-[11px] text-slate-400 leading-snug font-medium">
                      Google tizimda kirishda xato bersa, <span className="text-red-400 font-bold select-all font-mono">{window.location.hostname}</span> domeningizni Firebase console panelida ruxsat etilgan domenlar ro'yxatiga (Authorized domains) kiritish kerak bo'ladi.
                    </p>
                    <a 
                      href="https://console.firebase.google.com/" 
                      target="_blank" 
                      rel="noreferrer" 
                      className="inline-flex items-center gap-1 text-[11px] text-blue-400 hover:text-blue-300 hover:underline font-black cursor-pointer"
                    >
                      Firebase Console ochish
                      <ExternalLink size={10} />
                    </a>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {active === 'dashboard' && (
            <div className="space-y-6">
              {/* Dollar Exchange Rate Controller Widget bar */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-6 animate-in slide-in-from-bottom duration-500">
                <div className="p-7 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-[2rem] shadow-sm hover:translate-y-[-4px] transition-all flex flex-col justify-between">
                   <div>
                     <Package className="text-blue-500 mb-3" size={20} />
                     <p className="text-[9.5px] font-black text-gray-450 dark:text-gray-400 uppercase tracking-widest mb-1 font-mono">Ombor Turlari</p>
                     <p className="text-2xl font-black text-slate-800 dark:text-white">{stats.count} <span className="text-xs font-normal text-gray-450 dark:text-slate-400">tovar</span></p>
                   </div>
                </div>

                <div className="p-7 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-[2rem] shadow-sm hover:translate-y-[-4px] transition-all flex flex-col justify-between">
                   <div>
                     <Tag className="text-indigo-500 mb-3" size={20} />
                     <p className="text-[9.5px] font-black text-gray-455 dark:text-gray-400 uppercase tracking-widest mb-1 font-mono font-bold">JAMI OMBOR QIYMATI</p>
                     <p className="text-base font-black text-indigo-600 dark:text-indigo-400 leading-tight">{stats.sum.toLocaleString()} so'm</p>
                     <p className="text-[11.5px] font-bold text-gray-500 dark:text-slate-400 font-mono mt-1">
                       ${(stats.sum / usdRate).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                     </p>
                   </div>
                </div>

                <div className="p-7 bg-slate-950 text-emerald-400 rounded-[2rem] shadow-xl hover:translate-y-[-4px] transition-all flex flex-col justify-between">
                   <div>
                     <ArrowUpRight className="text-emerald-400 mb-3" size={20} />
                     <p className="text-[9.5px] font-bold text-gray-400 uppercase tracking-widest mb-1 font-mono">Bugungi Kirim</p>
                     <p className="text-base font-black leading-tight text-white">{stats.todayKirim.toLocaleString()} so'm</p>
                     <p className="text-[11.5px] font-bold text-emerald-405 font-mono mt-1">
                       ${(stats.todayKirim / usdRate).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                     </p>
                   </div>
                </div>

                <div className="p-7 bg-slate-950 text-rose-400 rounded-[2rem] shadow-xl hover:translate-y-[-4px] transition-all flex flex-col justify-between">
                   <div>
                     <ArrowDownLeft className="text-rose-400 mb-3" size={20} />
                     <p className="text-[9.5px] font-bold text-gray-405 uppercase tracking-widest mb-1 font-mono">Bugungi Chiqim</p>
                     <p className="text-base font-black leading-tight text-white">{stats.todayChiqim.toLocaleString()} so'm</p>
                     <p className="text-[11.5px] font-bold text-rose-405 font-mono mt-1">
                       ${(stats.todayChiqim / usdRate).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                     </p>
                   </div>
                </div>

                <div className="p-7 bg-gradient-to-br from-indigo-950 to-indigo-900 text-white rounded-[2rem] shadow-xl hover:translate-y-[-4px] transition-all relative overflow-hidden group flex flex-col justify-between min-h-[145px]">
                   <div className="absolute right-[-10px] bottom-[-20px] opacity-[0.06] font-mono font-black text-[90px] select-none text-emerald-200">$</div>
                   <div>
                     <div className="flex items-center justify-between mb-2">
                       <Coins className="text-emerald-400" size={20} />
                       <div className="flex items-center gap-1.5 z-10">
                         {rateSource === 'api' ? (
                           <span className="text-[8px] bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded-md font-black uppercase tracking-wider font-mono">
                             Rasmiy (API)
                           </span>
                         ) : (
                           <span className="text-[8px] bg-amber-500/20 text-amber-400 px-1.5 py-0.5 rounded-md font-black uppercase tracking-wider font-mono">
                             Qo'lda
                           </span>
                         )}
                         <button 
                           onClick={(e) => { e.stopPropagation(); fetchLiveUsdRate(true); }}
                           disabled={isFetchingRate}
                           className="p-1.5 bg-indigo-900/80 hover:bg-indigo-800 disabled:opacity-50 text-indigo-200 hover:text-white rounded-lg transition-all"
                           title="Rasmiy kursni olish"
                         >
                           <RefreshCw size={11} className={isFetchingRate ? "animate-spin text-emerald-400" : ""} />
                         </button>
                       </div>
                     </div>
                     <p className="text-[9.5px] font-black text-indigo-200 uppercase tracking-widest mb-0.5 font-mono">💵 Valyuta kursi (USD)</p>
                     {isEditingRate ? (
                       <div className="flex items-center gap-1.5 mt-2">
                         <input 
                           type="number"
                           autoFocus
                           className="w-full px-2.5 py-1.5 bg-indigo-800 text-white border border-indigo-600 rounded-xl outline-none font-bold text-xs"
                           value={tempRate}
                           onChange={e => setTempRate(e.target.value)}
                           onKeyDown={e => {
                             if (e.key === 'Enter') {
                               const rateNum = Number(tempRate);
                               if (rateNum > 0) handleUpdateUsdRate(rateNum, 'manual');
                               setIsEditingRate(false);
                             }
                           }}
                           placeholder="12800"
                         />
                         <button 
                           onClick={() => {
                             const rateNum = Number(tempRate);
                             if (rateNum > 0) {
                               handleUpdateUsdRate(rateNum, 'manual');
                             }
                             setIsEditingRate(false);
                           }}
                           className="p-1.5 bg-emerald-400 text-indigo-950 hover:bg-white rounded-lg transition-colors shrink-0"
                           title="Saqlash"
                         >
                           <Check size={12} />
                         </button>
                         <button 
                           onClick={() => setIsEditingRate(false)}
                           className="p-1.5 bg-indigo-800 text-indigo-200 hover:bg-indigo-700 rounded-lg transition-colors shrink-0 font-bold text-xs"
                           title="Bekor"
                         >
                           ×
                         </button>
                       </div>
                     ) : (
                       <div className="mt-1 flex flex-col gap-1">
                         <p className="text-sm font-extrabold font-mono leading-none">1$ = {usdRate.toLocaleString()} so'm</p>
                          <a 
                            href="https://www.google.com/finance/quote/USD-UZS" 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            className="text-[8px] font-bold tracking-wider text-emerald-300 hover:text-white underline transition-colors flex items-center justify-center gap-1 mt-1.5 text-center font-mono cursor-pointer"
                          >
                            <span>Google Finance (USD-UZS)</span>
                            <ExternalLink size={8} />
                          </a>
                         <button 
                           onClick={() => {
                             setTempRate(String(usdRate));
                             setIsEditingRate(true);
                           }}
                           className="mt-2 text-[8.5px] font-black tracking-widest uppercase bg-emerald-400 text-indigo-950 hover:bg-white px-2.5 py-1.5 rounded-xl transition-all duration-200 text-center block w-full shadow-md"
                         >
                           O'ZGARTIRISH
                         </button>
                       </div>
                     )}
                   </div>
                </div>

                {/* Browser Push Notification Controller Widget */}
                <div className="p-7 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-[2rem] shadow-sm hover:translate-y-[-4px] transition-all flex flex-col justify-between">
                   <div className="space-y-4 h-full flex flex-col justify-between">
                     <div>
                       <div className="flex items-center justify-between mb-2">
                         {notificationPermission === 'granted' ? (
                           <Bell className="text-emerald-500" size={17} />
                         ) : (
                           <BellOff className="text-amber-500 animate-pulse" size={17} />
                         )}
                         <span className={`text-[8px] px-2 py-0.5 rounded-full font-black uppercase tracking-wider ${
                           notificationPermission === 'granted' ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/20' :
                           notificationPermission === 'denied' ? 'bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-450 border border-rose-100 dark:border-rose-900/20' :
                           'bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-450 border border-amber-100 dark:border-amber-900/20'
                         }`}>
                           {notificationPermission === 'granted' ? "Faol" :
                            notificationPermission === 'denied' ? "Muted" :
                            notificationPermission === 'unsupported' ? "Suf" : "Kutilmoqda"}
                         </span>
                       </div>
                       <p className="text-[9.5px] font-black text-gray-450 dark:text-gray-400 uppercase tracking-widest mb-1.5 font-mono">Bildirishnomalar</p>
                       
                       {notificationPermission === 'granted' ? (
                         <p className="text-[10px] font-bold text-gray-500 dark:text-slate-400 leading-snug">
                           Zaxiralar minimal limitdan pasayganda desktop xabarlarini yuboramiz.
                         </p>
                       ) : notificationPermission === 'denied' ? (
                         <p className="text-[10px] font-bold text-rose-500 dark:text-rose-400 leading-snug">
                           Xabarlar bloklangan. Sayt sozlamalaridan ruxsat bering.
                         </p>
                       ) : notificationPermission === 'unsupported' ? (
                         <p className="text-[10px] font-semibold text-gray-450 dark:text-slate-500 leading-snug">
                           Ushbu brauzerda bildirishnoma qo'llab-quvvatlanmaydi.
                         </p>
                       ) : (
                         <p className="text-[10px] font-bold text-slate-500 dark:text-slate-405 leading-snug">
                           Zaxira kam qolganda real-vaqtda desktop xabarlarini yoqing.
                         </p>
                       )}
                     </div>

                     <div className="pt-2">
                       {notificationPermission === 'granted' ? (
                         <button 
                           type="button"
                           onClick={sendTestNotification}
                           className="w-full text-center py-2 bg-slate-50 dark:bg-slate-800 hover:bg-black dark:hover:bg-indigo-600 text-gray-800 dark:text-slate-200 hover:text-white dark:hover:text-white rounded-xl text-[9px] font-black uppercase tracking-widest transition-all cursor-pointer font-mono border border-gray-100 dark:border-slate-750 shadow-sm"
                         >
                           Sinab ko'rish
                         </button>
                       ) : (
                         <button 
                           type="button"
                           disabled={notificationPermission === 'unsupported'}
                           onClick={requestNotificationPermission}
                           className={`w-full text-center py-2 ${
                             notificationPermission === 'denied' ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 text-white active:scale-95'
                           } rounded-xl text-[9px] font-black uppercase tracking-widest transition-all cursor-pointer shadow-md shadow-blue-100`}
                         >
                           Ruxsat berish
                         </button>
                       )}
                     </div>
                   </div>
                </div>

              </div>

              {/* Periodic Backup Reminder Alert */}
              {needsBackupReminder && (
                <div className="p-8 bg-violet-50/75 border border-violet-200 rounded-[2.5rem] shadow-sm relative overflow-hidden animate-in slide-in-from-bottom duration-500">
                  <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                    <div className="flex items-start gap-4">
                      <div className="p-4 bg-violet-600 text-white rounded-3xl flex-shrink-0 animate-pulse">
                        <Database size={24} className="stroke-[3]" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-xl font-black text-violet-950 tracking-tight flex items-center gap-2">
                          Zaxira muddatini o'tkazib yubormang!
                        </h3>
                        <p className="text-xs font-bold text-violet-800/80 mt-1 max-w-4xl leading-relaxed">
                          {lastBackupDate ? (
                            <>
                              Siz oxirgi marta ma'lumotlarni <strong>{new Date(lastBackupDate).toLocaleDateString('uz-UZ')}</strong> kuni zaxiralagansiz. 
                              Oradagi tranzaksiyalar va tovarlar yo'qolishining oldini olish uchun zaxira faylini (.json) yuklab olishni tavsiya etamiz.
                            </>
                          ) : (
                            "Tizimingizda hali bitta ham zaxira nusxa yaratilmagan! Ma'lumotlaringiz xavfsizligini ta'minlash uchun hozir ilk bor zaxira faylini (.json) kompyuterga yuklab oling."
                          )}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 w-full md:w-auto justify-end">
                      <button
                        onClick={handleExportDatabase}
                        className="px-5 py-3.5 bg-violet-600 hover:bg-violet-700 text-white font-black text-[11px] uppercase tracking-widest rounded-xl transition-all duration-150 cursor-pointer shadow-md shadow-violet-100 hover:scale-105 active:scale-95 flex items-center gap-2"
                      >
                        <Download size={13} />
                        HOZIR ZAXIRALASH
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Threshold-Based Low Stock Alert System Widget */}
              {lowStockProducts.length > 0 && (
                <div className="p-8 bg-amber-50/70 border border-amber-250 rounded-[2.5rem] shadow-sm relative overflow-hidden animate-in slide-in-from-bottom duration-500">
                  <div className="flex flex-col md:flex-row items-start gap-4">
                    <div className="p-4 bg-amber-500 text-white rounded-3xl flex-shrink-0 animate-bounce self-start md:self-center">
                      <AlertTriangle size={24} className="stroke-[3]" />
                    </div>
                    <div className="flex-1 w-full">
                      <h3 className="text-xl font-black text-amber-950 tracking-tight flex flex-wrap items-center gap-2">
                        Omborda zaxirasi kam mahsulotlar aniqlandi!
                        <span className="bg-amber-600 text-white text-[10px] font-black uppercase px-3 py-1 rounded-full">
                          {lowStockProducts.length} TA MAHSULOT
                        </span>
                      </h3>
                      <p className="text-xs font-bold text-amber-800/80 mt-1 max-w-4xl">
                        Quyidagi mahsulotlar miqdori siz belgilagan minimal chegaradan kam qolgan. Zaxiralar to'ldirilishi va operatsiyalarning uzluksiz bo'lishi uchun tezda qabulni amalga oshirishingiz mumkin.
                      </p>

                      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {lowStockProducts.map((p) => (
                          <div key={p.id} className="p-4 bg-white/90 backdrop-blur-sm border border-amber-100 rounded-2xl flex items-center justify-between shadow-sm hover:shadow-md transition-all group">
                            <div className="min-w-0 pr-3">
                              <p className="font-extrabold text-sm text-gray-900 truncate" title={p.name}>
                                {p.name}
                              </p>
                              <div className="flex items-center gap-2 mt-1">
                                <span className="text-xs font-black text-rose-600 bg-rose-50 px-2 py-0.5 rounded-lg flex items-center gap-1">
                                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />
                                  {p.quantity} {p.unit}
                                </span>
                                <span className="text-[10px] text-gray-400 font-bold font-mono">
                                  Min: {p.minLimit ?? 10}
                                </span>
                              </div>
                            </div>
                            <button
                              onClick={() => setActionModal({ open: true, product: p, type: 'kirim' })}
                              className="px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-white font-black text-[10px] uppercase tracking-widest rounded-xl transition-all duration-150 shrink-0 cursor-pointer shadow-md shadow-amber-100 hover:scale-105 active:scale-95"
                            >
                              Qabul
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Dashboard Layout Charts Section */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Dynamic Recharts Bar Chart Comparing Inbound (Kirim) and Outbound (Chiqim) */}
                <div className="lg:col-span-2 p-8 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-[2.5rem] shadow-sm relative overflow-hidden flex flex-col justify-between animate-in slide-in-from-bottom duration-500 delay-150">
                  <div>
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                      <div>
                        <h3 className="text-xl font-black tracking-tight flex items-center gap-2 text-slate-800 dark:text-white">
                          <BarChart3 className="text-indigo-600 dark:text-indigo-400" size={22} />
                          Yillik Kirim va Chiqim Tahlili
                        </h3>
                        <p className="text-xs font-semibold text-gray-450 dark:text-slate-400 mt-1">
                          {new Date().getFullYear()}-yil bo'yicha joriy ombor kirim va sotuv statistikasi (so'mda)
                        </p>
                      </div>
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-4 bg-[#FBFBFB] dark:bg-slate-800 px-5 py-3 rounded-2xl border border-gray-100 dark:border-slate-700 font-mono text-xs font-bold leading-none">
                          <div className="flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
                            <span className="text-gray-400 dark:text-slate-400">Jami Kirim:</span>
                            <span className="text-gray-950 dark:text-slate-100 font-black">
                              {monthlyChartData.reduce((acc, curr) => acc + curr.kirim, 0).toLocaleString()} so'm
                            </span>
                          </div>
                          <div className="hidden sm:block h-4 w-px bg-gray-200 dark:bg-slate-700" />
                          <div className="flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block" />
                            <span className="text-gray-400 dark:text-slate-400">Jami Chiqim:</span>
                            <span className="text-gray-950 dark:text-slate-100 font-black">
                              {monthlyChartData.reduce((acc, curr) => acc + curr.chiqim, 0).toLocaleString()} so'm
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={handleDownloadPdf}
                          className="px-5 py-3 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white rounded-2xl text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2 shadow-lg shadow-indigo-100/50 dark:shadow-none hover:shadow-indigo-200/50 font-sans"
                        >
                          <FileDown size={14} className="stroke-[2.5]" />
                          <span>PDF Hisobot</span>
                        </button>
                      </div>
                    </div>

                    <div className="h-80 md:h-[350px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={monthlyChartData}
                          margin={{ top: 20, right: 10, left: 10, bottom: 5 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
                          <XAxis 
                            dataKey="month" 
                            tickLine={false} 
                            axisLine={false} 
                            tick={{ fill: '#9CA3AF', fontSize: 11, fontWeight: 700 }}
                          />
                          <YAxis 
                            tickLine={false} 
                            axisLine={false} 
                            tick={{ fill: '#9CA3AF', fontSize: 10, fontWeight: 500 }}
                            tickFormatter={(value) => {
                              if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
                              if (value >= 1_005) return `${(value / 1_000).toFixed(0)}K`;
                              return `${value}`;
                            }}
                          />
                          <ChartTooltip
                            cursor={{ fill: '#F9FAFB' }}
                            content={({ active: tooltipActive, payload }) => {
                              if (tooltipActive && payload && payload.length) {
                                return (
                                  <div className="bg-slate-950 text-white p-4 rounded-2xl shadow-xl border border-slate-800 text-xs font-sans space-y-2">
                                    <p className="font-black text-[11px] uppercase tracking-wider text-slate-400">
                                      {payload[0].payload.month} ({new Date().getFullYear()})
                                    </p>
                                    <div className="space-y-1.5">
                                      <div className="flex items-center justify-between gap-6">
                                        <div className="flex items-center gap-1.5 font-medium">
                                          <span className="w-2 h-2 rounded-full bg-emerald-400" />
                                          <span className="text-slate-300">Kirim:</span>
                                        </div>
                                        <span className="font-extrabold text-emerald-400">
                                          {payload[0].value?.toLocaleString()} so'm
                                        </span>
                                      </div>
                                      <div className="flex items-center justify-between gap-6">
                                        <div className="flex items-center gap-1.5 font-medium">
                                          <span className="w-2 h-2 rounded-full bg-rose-400" />
                                          <span className="text-slate-300">Chiqim:</span>
                                        </div>
                                        <span className="font-extrabold text-rose-450">
                                          {payload[1].value?.toLocaleString()} so'm
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                );
                              }
                              return null;
                            }}
                          />
                          <Legend 
                            verticalAlign="top" 
                            height={36} 
                            iconType="circle"
                            iconSize={8}
                            formatter={(value) => {
                              return <span className="text-xs font-black text-gray-400 uppercase tracking-wider ml-1 font-sans">{value === 'kirim' ? 'Kirim' : 'Chiqim'}</span>;
                            }}
                          />
                          <Bar 
                            dataKey="kirim" 
                            name="kirim" 
                            fill="#10b981" 
                            radius={[6, 6, 0, 0]} 
                            maxBarSize={40}
                          />
                          <Bar 
                            dataKey="chiqim" 
                            name="chiqim" 
                            fill="#f43f5e" 
                            radius={[6, 6, 0, 0]} 
                            maxBarSize={40}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                {/* Top Categories by Value Widget Column */}
                <div className="p-8 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-[2.5rem] shadow-sm relative overflow-hidden flex flex-col justify-between animate-in slide-in-from-bottom duration-500 delay-200">
                  <div>
                    <h3 className="text-xl font-black tracking-tight text-slate-800 dark:text-white flex items-center gap-2">
                      <PieIcon className="text-indigo-600 dark:text-indigo-400" size={22} />
                      Kategoriyalar Ulushi
                    </h3>
                    <p className="text-xs font-semibold text-gray-400 mt-1 leading-snug">
                      Joriy zaxiradagi tovarlarning umumiy qiymati bo'yicha ulushi (so'mda)
                    </p>
                  </div>

                  {/* Recharts PieChart container */}
                  <div className="h-56 w-full flex items-center justify-center my-4 relative">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={categoriesValueData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {categoriesValueData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <ChartTooltip
                          content={({ active: tooltipActive, payload }) => {
                            if (tooltipActive && payload && payload.length) {
                              const data = payload[0].payload;
                              const totalValue = categoriesValueData.reduce((acc, curr) => acc + curr.value, 0);
                              const pct = totalValue > 0 ? ((data.value / totalValue) * 100).toFixed(1) : '0.0';
                              return (
                                <div className="bg-slate-950 text-white p-3.5 rounded-2xl shadow-xl border border-slate-800 text-xs font-sans space-y-1 z-50">
                                  <p className="font-black text-[10.5px] uppercase tracking-wider" style={{ color: data.color }}>
                                    {data.name}
                                  </p>
                                  <p className="font-extrabold text-white">
                                    {data.value.toLocaleString()} so'm
                                  </p>
                                  <p className="text-[10px] text-slate-400 font-bold">
                                    Ulush: {pct}%
                                  </p>
                                </div>
                              );
                            }
                            return null;
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    
                    {/* Centered Total Inventory Value block */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none select-none">
                      <span className="text-[9px] font-black tracking-wider text-gray-400 uppercase">JAMI OMBOR</span>
                      <span className="text-sm font-black text-indigo-950 tracking-tight leading-none mt-1">
                        {categoriesValueData.reduce((acc, curr) => acc + curr.value, 0).toLocaleString()} UZS
                      </span>
                    </div>
                  </div>

                  {/* List of categories with progress values */}
                  <div className="space-y-3.5 pt-3 border-t border-gray-50 flex-1 flex flex-col justify-end">
                    {categoriesValueData.map((cat) => {
                      const totalValue = categoriesValueData.reduce((acc, curr) => acc + curr.value, 0);
                      const percentage = totalValue > 0 ? (cat.value / totalValue) * 100 : 0;
                      return (
                        <div key={cat.id} className="space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                              <span className="font-bold text-gray-700 truncate">{cat.name}</span>
                            </div>
                            <div className="text-right font-mono font-bold shrink-0">
                              <span className="text-gray-950 font-black mr-1">{cat.value.toLocaleString()} so'm</span>
                              <span className="text-[9.5px] text-gray-400">({percentage.toFixed(1)}%)</span>
                            </div>
                          </div>
                          
                          {/* Track progress bar */}
                          <div className="h-1.5 w-full bg-slate-50 border border-gray-100 rounded-full overflow-hidden">
                            <div 
                              className="h-full rounded-full transition-all duration-1000 ease-out" 
                              style={{ 
                                width: `${percentage}%`,
                                backgroundColor: cat.color
                              }} 
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* TOP 5 Sales & Revenue Analytics Section */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-in slide-in-from-bottom duration-500 delay-250">
                
                {/* Top 5 Best-Selling Products */}
                <div className="p-8 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-[2.5rem] shadow-sm relative overflow-hidden flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-3 mb-6">
                      <div className="p-3.5 bg-amber-50 dark:bg-amber-950/20 text-amber-500 dark:text-amber-400 rounded-2xl">
                        <Award size={24} className="stroke-[2.5] animate-pulse" />
                      </div>
                      <div>
                        <h3 className="text-xl font-black text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
                          Eng Ko'p Sotilgan Mahsulotlar (TOP 5)
                        </h3>
                        <p className="text-xs font-semibold text-gray-405 dark:text-slate-400 mt-0.5">
                          Sotilgan jismoniy hajmi (dona/metr) bo'yicha eng xaridorgir tovarlar
                        </p>
                      </div>
                    </div>

                    {topProductsData.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-12 text-center">
                        <div className="w-16 h-16 rounded-full bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-slate-350 dark:text-slate-500 mb-4 border border-slate-100 dark:border-slate-700">
                          <Package size={28} className="stroke-[1.5]" />
                        </div>
                        <p className="text-sm font-bold text-gray-500 dark:text-slate-400">Hozircha sotilgan tovarlar mavjud emas</p>
                        <p className="text-[11px] text-gray-400 dark:text-slate-500 mt-1">Sotuv tranzaksiyalari amalga oshirilgach, TOP 5 ro'yxat shakllanadi</p>
                      </div>
                    ) : (
                      <div className="space-y-5">
                        {(() => {
                          const maxQty = Math.max(...topProductsData.map(p => p.totalQty), 1);
                          return topProductsData.map((item, index) => {
                            const percentOfMax = (item.totalQty / maxQty) * 100;
                            const catObj = CATEGORIES.find(c => c.id === item.category);
                            const catColor = catObj?.color || '#94a3b8';
                            return (
                              <div key={item.productId || index} className="group relative bg-[#FBFBFB] dark:bg-slate-950 p-4 rounded-3xl border border-gray-100 dark:border-slate-900/60 hover:border-gray-200 dark:hover:border-slate-800 transition-all duration-300">
                                <div className="flex items-center gap-3.5">
                                  <div className="relative shrink-0">
                                    {item.imageUrl ? (
                                      <img 
                                        src={item.imageUrl} 
                                        alt={item.productName} 
                                        className="w-12 h-12 rounded-2xl object-cover border border-gray-100 dark:border-slate-800"
                                        referrerPolicy="no-referrer"
                                      />
                                    ) : (
                                      <div className="w-12 h-12 rounded-2xl flex items-center justify-center font-black text-sm border border-slate-100 dark:border-slate-800" style={{ backgroundColor: `${catColor}15`, color: catColor }}>
                                        {index + 1}
                                      </div>
                                    )}
                                    <span className="absolute -top-2 -right-2 w-5 h-5 bg-black text-emerald-400 dark:bg-slate-800 dark:text-emerald-300 text-[10px] font-black rounded-full flex items-center justify-center border-2 border-white dark:border-slate-950 shadow-sm">
                                      #{index + 1}
                                    </span>
                                  </div>

                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between gap-2">
                                      <h4 className="text-sm font-extrabold text-gray-900 dark:text-slate-100 truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                                        {item.productName}
                                      </h4>
                                      <span className="text-xs font-black text-slate-950 dark:text-white shrink-0 font-mono">
                                        {item.totalQty.toLocaleString()} {item.unit}
                                      </span>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2 mt-1.5">
                                      {item.barcode && (
                                        <span className="text-[10px] text-slate-450 dark:text-slate-500 font-mono font-bold bg-slate-100/80 dark:bg-slate-900 px-1.5 py-0.5 rounded-lg border border-slate-100/50 dark:border-slate-800">
                                          SHTRIX: {item.barcode}
                                        </span>
                                      )}
                                      <span className="text-[11px] font-semibold text-gray-400">
                                        Umumiy tushum:
                                      </span>
                                      <span className="text-[11px] font-black text-emerald-600 dark:text-emerald-400">
                                        {item.totalRevenue.toLocaleString()} so'm
                                      </span>
                                      <span className="text-[10px] font-bold text-gray-400 dark:text-slate-500 font-mono">
                                        (~${(item.totalRevenue / usdRate).toLocaleString('en-US', { maximumFractionDigits: 1 })})
                                      </span>
                                    </div>

                                    <div className="mt-3 h-1.5 w-full bg-gray-50 dark:bg-slate-900 rounded-full overflow-hidden">
                                      <div 
                                        className="h-full rounded-full transition-all duration-1000 ease-out"
                                        style={{ 
                                          width: `${percentOfMax}%`,
                                          backgroundColor: catColor 
                                        }}
                                      />
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          });
                        })()}
                      </div>
                    )}
                  </div>
                </div>

                {/* Highest Revenue Categories */}
                <div className="p-8 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-[2.5rem] shadow-sm relative overflow-hidden flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-3 mb-6">
                      <div className="p-3.5 bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400 rounded-2xl">
                        <TrendingUp size={24} className="stroke-[2.5]" />
                      </div>
                      <div>
                        <h3 className="text-xl font-black text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
                          Eng Yuqori Daromad Keltirgan Kategoriyalar
                        </h3>
                        <p className="text-xs font-semibold text-gray-450 dark:text-slate-400 mt-0.5">
                          Sotuvdan tushgan jami pul miqdori bo'yicha tahlil (so'mda)
                        </p>
                      </div>
                    </div>

                    {(() => {
                      const totalSalesRevenue = topCategoriesBySalesData.reduce((acc, curr) => acc + curr.revenue, 0);
                      const maxRevenue = Math.max(...topCategoriesBySalesData.map(c => c.revenue), 1);

                      if (totalSalesRevenue === 0) {
                        return (
                          <div className="flex flex-col items-center justify-center py-12 text-center h-full">
                            <div className="w-16 h-16 rounded-full bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-slate-350 dark:text-slate-500 mb-4 border border-slate-100 dark:border-slate-700">
                              <Coins size={28} className="stroke-[1.5]" />
                            </div>
                            <p className="text-sm font-bold text-gray-500 dark:text-slate-400">Hozircha moliyaviy tushum mavjud emas</p>
                            <p className="text-[11px] text-gray-400 dark:text-slate-500 mt-1">Sotuvlardan tushum qayd etilgach, kategorial daromad tahlili ko'rsatiladi</p>
                          </div>
                        );
                      }

                      return (
                        <div className="space-y-6">
                          {topCategoriesBySalesData.map((cat) => {
                            const percentageOfTotal = totalSalesRevenue > 0 ? (cat.revenue / totalSalesRevenue) * 100 : 0;
                            const percentageOfMax = maxRevenue > 0 ? (cat.revenue / maxRevenue) * 100 : 0;
                            const IconComponent = cat.icon || Box;

                            return (
                              <div key={cat.id} className="space-y-2">
                                <div className="flex items-center justify-between text-xs">
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <div className="p-2.5 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: `${cat.color}12`, color: cat.color }}>
                                      <IconComponent size={16} className="stroke-[2.5]" />
                                    </div>
                                    <span className="font-extrabold text-gray-850 dark:text-slate-200 truncate">{cat.name}</span>
                                  </div>
                                  
                                  <div className="text-right font-mono font-bold shrink-0">
                                    <span className="text-gray-950 dark:text-slate-100 font-black mr-1.5">{cat.revenue.toLocaleString()} so'm</span>
                                    <span className="text-[10px] text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded-lg">
                                      {percentageOfTotal.toFixed(1)}% ulush
                                    </span>
                                  </div>
                                </div>
                                
                                <div className="flex items-center gap-3">
                                  <div className="h-2 w-full bg-slate-50 dark:bg-slate-900 border border-gray-100/50 dark:border-slate-800 rounded-full overflow-hidden">
                                    <div 
                                      className="h-full rounded-full transition-all duration-1000 ease-out" 
                                      style={{ 
                                        width: `${percentageOfMax}%`,
                                        backgroundColor: cat.color
                                      }} 
                                    />
                                  </div>
                                  <span className="text-[10px] font-extrabold text-slate-400 w-12 text-right font-mono">
                                    ${(cat.revenue / usdRate).toLocaleString('en-US', { maximumFractionDigits: 0 })}
                                  </span>
                                </div>
                              </div>
                            );
                          })}

                          {/* Sales aggregate summary banner */}
                          <div className="mt-4 p-4 bg-indigo-50/40 dark:bg-indigo-950/20 border border-indigo-100/30 dark:border-indigo-900/40 rounded-2xl flex items-center justify-between text-xs">
                            <span className="font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider text-[10px]">Jami sotuv tushumi:</span>
                            <span className="font-black text-indigo-950 dark:text-indigo-300 font-mono text-sm">
                              {totalSalesRevenue.toLocaleString()} so'm (~${(totalSalesRevenue / usdRate).toLocaleString('en-US', { maximumFractionDigits: 0 })})
                            </span>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              </div>

              {/* Database Backup & Export Panel */}
              <div className="p-8 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-[2.5rem] shadow-sm relative overflow-hidden animate-in slide-in-from-bottom duration-500 delay-300">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  <div className="space-y-3 max-w-2xl">
                    <div className="flex items-center gap-3">
                      <div className="p-3 bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400 rounded-2xl">
                        <Database size={22} className="stroke-[2.5]" />
                      </div>
                      <div>
                        <h3 className="text-xl font-black text-gray-900 dark:text-white tracking-tight">Ma'lumotlar omborini zaxiralash</h3>
                        <p className="text-xs font-semibold text-gray-405 dark:text-slate-400 mt-0.5">Tizimdagi barcha mahsulotlar va tranzaksiyalar tarixini saqlab qo'yish va qayta tiklash uchun eksport qilish</p>
                      </div>
                    </div>
                    
                    <div className="flex flex-wrap items-center gap-3 pt-2 text-xs">
                      <div className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl font-bold font-mono">
                        <Calendar size={13} className="text-gray-400" />
                        <span className="text-gray-400 dark:text-slate-400">Oxirgi zaxira:</span>
                        {lastBackupDate ? (
                          <span className="text-gray-950 dark:text-slate-200 font-black">
                            {new Date(lastBackupDate).toLocaleString('uz-UZ', {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                        ) : (
                          <span className="text-amber-600 font-black animate-pulse bg-amber-50 px-1.5 py-0.5 rounded-md">YARATILMAGAN</span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 border border-gray-100 rounded-xl font-bold">
                        <span className="text-gray-400 font-mono">Eslatma davri:</span>
                        <select 
                          className="bg-transparent border-none font-black text-gray-950 outline-none cursor-pointer text-xs" 
                          value={backupIntervalDays}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setBackupIntervalDays(val);
                            safeStorage.setItem('backup_interval_days', String(val));
                          }}
                        >
                          <option value={1}>Har kuni (1 kun)</option>
                          <option value={3}>Har 3 kunda</option>
                          <option value={7}>Har haftada (7 kun)</option>
                          <option value={15}>Har 15 kunda</option>
                          <option value={30}>Har oyda (30 kun)</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0 self-start lg:self-center">
                    <AnimatePresence mode="wait">
                      {showBackupSuccess ? (
                        <motion.div 
                          key="success"
                          initial={{ scale: 0.8, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0.8, opacity: 0 }}
                          className="flex items-center gap-2 px-6 py-4 bg-emerald-50 border border-emerald-200 text-emerald-600 rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg shadow-emerald-50/50"
                        >
                          <Check size={16} className="stroke-[3]" />
                          <span>Zaxira yuklab olindi!</span>
                        </motion.div>
                      ) : (
                        <motion.button
                          key="button"
                          onClick={handleExportDatabase}
                          className="px-6 py-4.5 bg-black hover:bg-slate-900 text-white font-black text-xs uppercase tracking-widest rounded-2xl transition-all duration-200 shadow-xl hover:shadow-2xl hover:-translate-y-0.5 active:scale-95 flex items-center gap-2.5 cursor-pointer"
                        >
                          <Download size={14} className="stroke-[2.5]" />
                          Ma'lumotlarni Yuklab Olish (JSON)
                        </motion.button>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>

              {/* AI Analitika va Tahlillar Bo'limi */}
              <div className="pt-4 border-t border-gray-100 dark:border-slate-800 animate-in slide-in-from-bottom duration-500 delay-300">
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-3.5 bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400 rounded-3xl">
                    <Sparkles size={24} className="animate-pulse text-indigo-500" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-slate-800 dark:text-white tracking-tight flex items-center gap-2">
                      AI Analitika & Moliyaviy Tahlillar
                    </h2>
                    <p className="text-xs font-semibold text-gray-400 dark:text-slate-400 mt-0.5">Savdo va xaridlar ko'rsatkichlari dinamikasi, foyda/zarar tahlili va professional biznes maslahatlari</p>
                  </div>
                </div>

                <AIAnalyticsSection 
                  products={products} 
                  transactions={transactions} 
                  usdRate={usdRate} 
                />
              </div>

            </div>
          )}

          {active === 'archive' ? (
              <div className="space-y-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center justify-between w-full md:w-auto gap-6">
                        <div>
                            <h2 className="text-2xl font-black tracking-tight">Harakatlar Tarixi</h2>
                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest bg-gray-100 px-4 py-1.5 rounded-full mt-1 inline-block">Oxirgi harakatlar yuqorida</span>
                        </div>
                        {filteredTransactions.length > 0 && (
                            <button 
                                onClick={handleClearAllTransactions} 
                                className="px-5 py-3 bg-rose-50 text-rose-500 hover:bg-rose-500 hover:text-white rounded-2xl text-xs font-black uppercase tracking-widest transition-all shadow-md shadow-rose-100/50 flex items-center gap-2 cursor-pointer"
                            >
                                <Trash2 size={14} />
                                Tarixni tozalash
                            </button>
                        )}
                    </div>

                    {/* Category tabs inside archive */}
                    <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
                        <button onClick={() => setSubFilter('')} className={`px-5 py-3 rounded-2xl text-xs font-black uppercase tracking-widest whitespace-nowrap transition-all ${subFilter === '' ? 'bg-black text-white shadow-lg' : 'bg-white border border-gray-100 text-gray-400 font-bold'}`}>Barchasi</button>
                        {CATEGORIES.map(cat => {
                            const Icon = cat.icon;
                            return (
                                <button key={cat.id} onClick={() => setSubFilter(cat.id)} className={`px-5 py-3 rounded-2xl text-xs font-black uppercase tracking-widest whitespace-nowrap transition-all flex items-center gap-2 ${subFilter === cat.id ? 'bg-black text-white shadow-lg' : 'bg-white border border-gray-100 text-gray-400 font-bold'}`}>
                                    <Icon size={14} style={{ color: subFilter === cat.id ? '#FFF' : cat.color }} />
                                    {cat.name}
                                </button>
                            );
                        })}
                    </div>
                </div>
                <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-[3rem] overflow-x-auto shadow-xl dark:shadow-none shadow-gray-100 animate-in fade-in duration-500">
                    <table className="w-full text-left min-w-[800px]">
                        <thead className="bg-[#FAFAFA] dark:bg-slate-850 border-b border-gray-50 dark:border-slate-800/60">
                            <tr>
                                <th className="px-10 py-7 text-[11px] font-black text-gray-300 uppercase tracking-widest">Vaqt</th>
                                <th className="px-10 py-7 text-[11px] font-black text-gray-300 uppercase tracking-widest">Mahsulot</th>
                                <th className="px-10 py-7 text-[11px] font-black text-gray-300 uppercase tracking-widest text-center">Turi</th>
                                <th className="px-10 py-7 text-[11px] font-black text-gray-300 uppercase tracking-widest">Miqdor</th>
                                <th className="px-10 py-7 text-[11px] font-black text-gray-300 uppercase tracking-widest">Summa</th>
                                <th className="px-10 py-7 text-[11px] font-black text-gray-300 uppercase tracking-widest text-right">Amal</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {paginatedTransactions.map(tx => (
                                <tr key={tx.id} className="hover:bg-gray-50/50 transition-all group">
                                    <td className="px-10 py-6">
                                        <div className="flex flex-col">
                                            <span className="text-sm font-bold">{tx.createdAt?.toDate?.().toLocaleDateString('uz-UZ')}</span>
                                            <span className="text-[10px] text-gray-300 font-mono tracking-tighter">{tx.createdAt?.toDate?.().toLocaleTimeString('uz-UZ')}</span>
                                        </div>
                                    </td>
                                    <td className="px-10 py-6">
                                        <span className="font-black text-gray-900">{tx.productName}</span>
                                    </td>
                                    <td className="px-10 py-6 text-center">
                                        <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${tx.type === 'kirim' ? 'bg-emerald-50 text-emerald-500' : 'bg-rose-50 text-rose-500'}`}>
                                            {tx.type}
                                        </span>
                                    </td>
                                    <td className="px-10 py-6 font-mono font-bold text-sm">
                                        {tx.quantity} <span className="text-gray-300 text-[10px]">dona</span>
                                    </td>
                                    <td className="px-10 py-6">
                                        <div className="flex flex-col">
                                            <span className={`text-sm font-black ${tx.type === 'kirim' ? 'text-emerald-500' : 'text-rose-500'}`}>{tx.totalAmount?.toLocaleString()} so'm</span>
                                            {tx.totalAmount && (
                                              <span className="text-[11px] font-bold text-emerald-600 font-mono">
                                                ${(tx.totalAmount / usdRate).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                              </span>
                                            )}
                                            {tx.discount > 0 && <span className="text-[10px] text-rose-400 font-bold italic">(-{tx.discount?.toLocaleString()} so'm chegirma)</span>}
                                        </div>
                                    </td>
                                    <td className="px-10 py-6 text-right flex items-center justify-end gap-2">
                                        <button 
                                            title="Chekni chop etish / ko'rish" 
                                            onClick={() => setSelectedReceiptTx(tx)} 
                                            className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl hover:bg-indigo-600 hover:text-white transition-all cursor-pointer inline-flex items-center justify-center shadow-md shadow-indigo-100/50"
                                        >
                                            <Receipt size={16} />
                                        </button>
                                        <button 
                                            title="Tarixdan o'chirish" 
                                            onClick={() => handleDeleteTransaction(tx.id)} 
                                            className="p-2.5 bg-rose-50 text-rose-500 rounded-xl hover:bg-rose-500 hover:text-white transition-all cursor-pointer inline-flex items-center justify-center shadow-md shadow-rose-100/50"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Transaction Pagination Controls */}
                {totalTxPages > 1 && (
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 pb-2 border-t border-gray-100 mt-4 px-6">
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                      Jami {filteredTransactions.length} tadan {Math.min(filteredTransactions.length, (txPage - 1) * TX_ITEMS_PER_PAGE + 1)}-{Math.min(filteredTransactions.length, txPage * TX_ITEMS_PER_PAGE)}-si ko'rinmoqda
                    </span>
                    <div className="flex items-center gap-1.5 font-mono">
                      <button
                        type="button"
                        disabled={txPage === 1}
                        onClick={() => setTxPage(p => Math.max(1, p - 1))}
                        className="px-4 py-2 bg-white hover:bg-gray-50 border border-gray-150 rounded-xl font-bold text-xs uppercase tracking-wider text-gray-700 disabled:opacity-55 disabled:cursor-not-allowed transition-all cursor-pointer"
                      >
                        Orqaga
                      </button>
                      <div className="px-3.5 py-1.5 bg-gray-50 border border-gray-150 rounded-xl text-xs font-black text-gray-800">
                        {txPage} / {totalTxPages}
                      </div>
                      <button
                        type="button"
                        disabled={txPage === totalTxPages}
                        onClick={() => setTxPage(p => Math.min(totalTxPages, p + 1))}
                        className="px-4 py-2 bg-white hover:bg-gray-50 border border-gray-150 rounded-xl font-bold text-xs uppercase tracking-wider text-gray-700 disabled:opacity-55 disabled:cursor-not-allowed transition-all cursor-pointer"
                      >
                        Oldinga
                      </button>
                    </div>
                  </div>
                )}
              </div>
          ) : (
            <>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="relative max-w-sm w-full group flex gap-2">
              <div className="relative flex-1 group">
                <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-300 group-focus-within:text-black transition-colors" size={20} />
                <input className="w-full pl-14 pr-6 py-5 bg-white border border-gray-100 rounded-3xl outline-none focus:ring-4 focus:ring-black/5 transition-all text-sm font-bold shadow-sm" placeholder="Mahsulot yoki shtrixkod..." value={search} onChange={e => setSearch(e.target.value)} />
              </div>
              <button 
                onClick={() => { setScannerCallback(null); setScannerOpen(true); }} 
                className="px-5 bg-black text-emerald-400 hover:text-white rounded-3xl transition-all flex items-center justify-center cursor-pointer border border-slate-900 duration-250 shrink-0" 
                title="Shtrixkod Skaneri (Kamera)"
              >
                <QrCode size={20} className="animate-pulse" />
              </button>
            </div>

            {/* Sub-category / Category filtering tabs */}
            <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
                <button onClick={() => setSubFilter('')} className={`px-5 py-3 rounded-2xl text-xs font-black uppercase tracking-widest whitespace-nowrap transition-all ${subFilter === '' ? 'bg-black text-white shadow-lg' : 'bg-white border border-gray-100'}`}>Barchasi</button>
                {active !== 'dashboard' && active !== 'trash' && SUB_CATEGORIES[active]?.map(sub => (
                    <button key={sub} onClick={() => setSubFilter(sub)} className={`px-5 py-3 rounded-2xl text-xs font-black uppercase tracking-widest whitespace-nowrap transition-all ${subFilter === sub ? 'bg-black text-white shadow-lg' : 'bg-white border border-gray-100'}`}>{sub}</button>
                ))}
                {active === 'trash' && CATEGORIES.map(cat => (
                    <button key={cat.id} onClick={() => setSubFilter(cat.id)} className={`px-5 py-3 rounded-2xl text-xs font-black uppercase tracking-widest whitespace-nowrap transition-all ${subFilter === cat.id ? 'bg-black text-white shadow-lg' : 'bg-white border border-gray-100'}`}>{cat.name}</button>
                ))}
            </div>
          </div>

          {/* Quick Filters Row */}
          <div className="flex flex-wrap items-center justify-between gap-4 mt-4 bg-slate-50/70 p-3 rounded-2xl border border-gray-100 w-full animate-in fade-in duration-300">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-mono font-black uppercase text-gray-400 tracking-wider flex items-center gap-1.5 px-3">
                <Filter size={12} className="text-gray-400" />
                Tezkor Filtr:
              </span>
              <button 
                type="button"
                onClick={() => setQuickFilter('all')} 
                className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${quickFilter === 'all' ? 'bg-indigo-600 text-white shadow-md' : 'bg-white border border-gray-100 text-gray-400 hover:text-gray-900 shadow-sm'}`}
              >
                Barchasi ({products.filter(p => p.status === 'active').length})
              </button>
              <button 
                type="button"
                onClick={() => setQuickFilter('lowStock')} 
                className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 ${quickFilter === 'lowStock' ? 'bg-rose-600 text-white shadow-md' : 'bg-rose-50/40 border border-rose-100 text-rose-600 hover:bg-rose-50 shadow-sm'}`}
              >
                ⚠️ Kam qolganlar ({products.filter(p => p.status === 'active' && p.quantity <= (p.minLimit ?? 10)).length})
              </button>
              <button 
                type="button"
                onClick={() => setQuickFilter('highStock')} 
                className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 ${quickFilter === 'highStock' ? 'bg-emerald-600 text-white shadow-md' : 'bg-emerald-50/40 border border-emerald-100 text-emerald-600 hover:bg-emerald-50 shadow-sm'}`}
              >
                ✅ Yetarli zaxira ({products.filter(p => p.status === 'active' && p.quantity > (p.minLimit ?? 10)).length})
              </button>
              <button 
                type="button"
                onClick={() => setQuickFilter('withImage')} 
                className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 ${quickFilter === 'withImage' ? 'bg-blue-600 text-white shadow-md' : 'bg-blue-50/40 border border-blue-100 text-blue-600 hover:bg-blue-50 shadow-sm'}`}
              >
                🖼️ Rasmlilar ({products.filter(p => p.status === 'active' && !!p.imageUrl).length})
              </button>
              <button 
                type="button"
                onClick={() => setQuickFilter('noBarcode')} 
                className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 ${quickFilter === 'noBarcode' ? 'bg-amber-600 text-white shadow-md' : 'bg-amber-50/40 border border-amber-100 text-amber-600 hover:bg-amber-50 shadow-sm'}`}
              >
                ⚡ Shtrixkodsiz ({products.filter(p => p.status === 'active' && !p.barcode).length})
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3 mr-2 md:mt-0 mt-2">
              <button
                type="button"
                onClick={handleToggleQuickSaleMode}
                className={`px-4.5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-2 shadow-sm border ${
                  isQuickSaleMode 
                    ? 'bg-rose-600 border-rose-500 text-white shadow-lg' 
                    : 'bg-white border-gray-150 text-gray-500 hover:text-gray-950'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${isQuickSaleMode ? 'bg-white animate-pulse' : 'bg-gray-300'}`} />
                ⚡ Tezkor Sotuv Rejimi: {isQuickSaleMode ? 'Yoniq' : "O'chiq"}
              </button>

              <button
                type="button"
                onClick={handleExportToExcel}
                className="px-4.5 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-2 shadow-lg shadow-emerald-150/40 font-sans"
              >
                <Download size={12} />
                EXCEL GA YUKLASH
              </button>
            </div>
          </div>

          {/* Complex Filters Bar (Turi va Narx diapazoni) */}
          <div className="flex flex-wrap items-center gap-4 mt-4 bg-white dark:bg-slate-900 p-5 rounded-3xl border border-gray-100 dark:border-slate-800 w-full animate-in fade-in duration-300 shadow-xl shadow-slate-100/40 dark:shadow-none relative overflow-hidden">
            <div className="absolute top-[-20px] left-[-20px] w-24 h-24 bg-indigo-500/5 rounded-full blur-xl pointer-events-none" />

            {/* Left label section */}
            <div className="flex items-center gap-2.5 font-sans shrink-0">
              <div className="p-2.5 bg-gradient-to-tr from-indigo-500 to-indigo-600 text-white rounded-2xl shadow-md shadow-indigo-100 dark:shadow-none">
                <Filter size={15} className="stroke-[2.5]" />
              </div>
              <div>
                <span className="text-xs font-black uppercase text-slate-800 dark:text-slate-200 tracking-wider block">Murakkab Filtrlar</span>
                <span className="text-[9.5px] font-bold text-gray-400 dark:text-slate-450 block">Turi va narx oralig'ini sozlash</span>
              </div>
            </div>

            <div className="h-8 w-px bg-gray-100 dark:bg-slate-800 hidden md:block shrink-0" />

            {/* Filter by Product Measurement Unit / Turi */}
            <div className="flex items-center gap-2.5 min-w-[200px] flex-1 sm:flex-initial">
              <span className="text-[10px] font-black uppercase text-slate-450 tracking-wider whitespace-nowrap hidden lg:inline-block">Mahsulot birligi:</span>
              <select
                value={turiFilter}
                onChange={e => setTuriFilter(e.target.value)}
                className="flex-1 bg-slate-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700 outline-none focus:ring-2 focus:ring-indigo-500 text-xs font-extrabold px-4 py-3 rounded-2xl cursor-pointer text-slate-700 dark:text-slate-300 hover:bg-slate-100/50 dark:hover:bg-slate-750 transition-all font-sans"
              >
                <option value="all">Barcha Turlari ({uniqueUnits.length})</option>
                {uniqueUnits.map(unit => (
                  <option key={unit} value={unit}>
                    {unit.toUpperCase()} ({products.filter(p => p.status === 'active' && p.unit?.toLowerCase().trim() === unit).length} ta)
                  </option>
                ))}
              </select>
            </div>

            {/* Filter by Price Range */}
            <div className="flex flex-wrap items-center gap-3 flex-1 md:flex-initial w-full md:w-auto">
              <span className="text-[10px] font-black uppercase text-slate-450 tracking-wider whitespace-nowrap hidden lg:inline-block">Narx diapazoni (UZS):</span>
              
              {/* Min Price Input */}
              <div className="relative flex-1 sm:w-36 sm:flex-initial">
                <input
                  type="number"
                  placeholder="Min narx..."
                  value={minPrice}
                  onChange={e => setMinPrice(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700 outline-none focus:ring-2 focus:ring-indigo-500 text-xs font-bold pl-4 pr-11 py-3 rounded-2xl text-slate-750 dark:text-slate-200 placeholder-slate-400 font-sans"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[9px] font-black text-slate-400 dark:text-slate-500">so'm</span>
              </div>

              <span className="text-gray-300 dark:text-slate-700 text-xs font-bold hidden sm:inline">dan</span>

              {/* Max Price Input */}
              <div className="relative flex-1 sm:w-36 sm:flex-initial">
                <input
                  type="number"
                  placeholder="Max narx..."
                  value={maxPrice}
                  onChange={e => setMaxPrice(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700 outline-none focus:ring-2 focus:ring-indigo-500 text-xs font-bold pl-4 pr-11 py-3 rounded-2xl text-slate-750 dark:text-slate-200 placeholder-slate-405 font-sans"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[9px] font-black text-slate-400 dark:text-slate-500">so'm</span>
              </div>

              {/* Min/Max dollar equivalent indicators if usdRate is available */}
              {(minPrice || maxPrice) && usdRate ? (
                <div className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 bg-indigo-50/40 dark:bg-indigo-950/20 border border-indigo-100/50 dark:border-indigo-900/30 rounded-xl px-3 py-2 shrink-0 flex items-center gap-1.5 leading-none shadow-sm font-sans animate-in zoom-in-95 duration-200">
                  <span className="scale-110">💵</span>
                  <span>
                    {minPrice ? `$${(Number(minPrice) / usdRate).toFixed(1)}` : '$0'}
                    {' ~ '}
                    {maxPrice ? `$${(Number(maxPrice) / usdRate).toFixed(1)}` : '∞'}
                  </span>
                </div>
              ) : null}

              {/* Clear filters trigger button if any filter is active */}
              {(turiFilter !== 'all' || minPrice !== '' || maxPrice !== '') && (
                <button
                  type="button"
                  onClick={() => {
                    setTuriFilter('all');
                    setMinPrice('');
                    setMaxPrice('');
                  }}
                  className="px-4 py-3 bg-rose-50 hover:bg-rose-500 text-rose-600 hover:text-white dark:bg-rose-950/10 dark:hover:bg-rose-600 border border-rose-100 dark:border-rose-900/40 rounded-2xl text-[10px] font-extrabold uppercase tracking-widest cursor-pointer duration-200 transition-all flex items-center gap-1.5 outline-none font-sans"
                  title="Filtirlarni o'chirish"
                >
                  <X size={12} className="stroke-[3]" />
                  <span>Tozalash</span>
                </button>
              )}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-[3rem] overflow-x-auto shadow-xl dark:shadow-none shadow-gray-100 animate-in fade-in duration-700">
            <table className="w-full text-left min-w-[800px]">
              <thead className="bg-[#FAFAFA] dark:bg-slate-850 border-b border-gray-50 dark:border-slate-800/60">
                <tr>
                  <th 
                    onClick={() => toggleSort('name')} 
                    className="px-10 py-7 text-[11px] font-black text-gray-400 hover:text-black uppercase tracking-[0.2em] cursor-pointer transition-colors select-none group"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Mahsulot Tarkibi</span>
                      {sortField === 'name' ? (
                        <span className="text-black font-extrabold">{sortOrder === 'asc' ? '▲' : '▼'}</span>
                      ) : (
                        <ArrowUpDown size={11} className="text-gray-300 group-hover:text-gray-500 transition-colors" />
                      )}
                    </div>
                  </th>
                  <th 
                    onClick={() => toggleSort('category')} 
                    className="px-10 py-7 text-[11px] font-black text-gray-400 hover:text-black uppercase tracking-[0.2em] cursor-pointer transition-colors select-none group"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Seh / Bolim</span>
                      {sortField === 'category' ? (
                        <span className="text-black font-extrabold">{sortOrder === 'asc' ? '▲' : '▼'}</span>
                      ) : (
                        <ArrowUpDown size={11} className="text-gray-300 group-hover:text-gray-500 transition-colors" />
                      )}
                    </div>
                  </th>
                  <th 
                    onClick={() => toggleSort('quantity')} 
                    className="px-10 py-7 text-[11px] font-black text-gray-400 hover:text-black uppercase tracking-[0.2em] cursor-pointer transition-colors select-none group"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Soni</span>
                      {sortField === 'quantity' ? (
                        <span className="text-black font-extrabold">{sortOrder === 'asc' ? '▲' : '▼'}</span>
                      ) : (
                        <ArrowUpDown size={11} className="text-gray-300 group-hover:text-gray-500 transition-colors" />
                      )}
                    </div>
                  </th>
                  <th 
                    onClick={() => toggleSort('price')} 
                    className="px-10 py-7 text-[11px] font-black text-gray-400 hover:text-black uppercase tracking-[0.2em] cursor-pointer transition-colors select-none group"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Narxi</span>
                      {sortField === 'price' ? (
                        <span className="text-black font-extrabold">{sortOrder === 'asc' ? '▲' : '▼'}</span>
                      ) : (
                        <ArrowUpDown size={11} className="text-gray-300 group-hover:text-gray-500 transition-colors" />
                      )}
                    </div>
                  </th>
                  <th className="px-10 py-7 text-[11px] font-black text-gray-300 uppercase tracking-[0.2em] text-right">Quick Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                    {paginatedProducts.map(p => (
                    <tr 
                      key={p.id} 
                      onClick={(e) => {
                        if (isQuickSaleMode && p.status !== 'deleted') {
                          const target = e.target as HTMLElement;
                          if (!target.closest('button') && !target.closest('a')) {
                            setActionModal({ open: true, product: p, type: 'chiqim', defaultQty: 1 });
                          }
                        }
                      }}
                      className={`hover:bg-gray-50/50 transition-colors group ${isQuickSaleMode && p.status !== 'deleted' ? 'cursor-pointer' : ''}`}
                    >
                        <td className="px-10 py-7">
                        <div className="flex items-center gap-4">
                            {/* Product Thumbnail with optional overlaid color circle */}
                            <div className="relative w-12 h-12 flex-shrink-0 select-none">
                                {p.imageUrl ? (
                                  <img 
                                    src={p.imageUrl} 
                                    alt={p.name} 
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full rounded-2xl object-cover border border-gray-100 shadow-sm" 
                                  />
                                ) : (
                                  <div className="w-full h-full rounded-2xl bg-gray-100 border border-gray-150 flex items-center justify-center text-xl text-gray-400">
                                    📦
                                  </div>
                                )}
                                {p.color && (
                                  <span 
                                    className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white shadow-md inline-block" 
                                    style={{ 
                                      backgroundColor: p.color === 'Oq' ? '#FFFFFF' : 
                                                      p.color === 'Qora' ? '#1A1A1A' : 
                                                      p.color === 'Qizil' ? '#EF4444' : 
                                                      p.color === "Ko'k" ? '#3B82F6' : 
                                                      p.color === 'Yashil' ? '#10B981' : 
                                                      p.color === 'Sariq' ? '#F59E0B' : 
                                                      p.color === 'Jigarrang' ? '#78350F' : 
                                                      p.color === 'Kulrang' ? '#6B7280' : 
                                                      '#E2E8F0'
                                    }} 
                                    title={`Rangi: ${p.color}`}
                                  />
                                )}
                            </div>

                            <div className="flex flex-col">
                                <div className="flex items-center gap-2.5">
                                    <button onClick={() => setDetailsProduct(p)} className="font-black text-lg group-hover:text-blue-600 transition-colors hover:underline text-left cursor-pointer">
                                      {p.name} {p.color && <span className="text-xs font-bold text-gray-400">({p.color})</span>}
                                    </button>
                                </div>
                                <div className="flex items-center gap-3 mt-1 text-[10px] font-mono">
                                    <span className="text-gray-300 italic">REF: {p.id.toUpperCase().slice(0, 8)}</span>
                                    {p.barcode && (
                                        <span className="text-emerald-500 font-bold bg-emerald-50 px-2 py-0.5 rounded flex items-center gap-1 leading-none">
                                            <span className="tracking-tighter font-extrabold text-[8px] select-none">█║▌</span> {p.barcode}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                        </td>
                        <td className="px-10 py-7">
                            <span className="px-4 py-1.5 rounded-full bg-gray-50 border border-gray-100 text-[10px] font-black uppercase tracking-tighter text-gray-400 italic">
                                {p.category} {p.subcategory && `// ${p.subcategory}`}
                            </span>
                        </td>
                        <td className="px-10 py-7">
                        {p.quantity <= (p.minLimit ?? 10) ? (
                          <div className="flex flex-col">
                            <div className="font-mono text-xl font-black text-rose-500 flex items-center gap-1.5">
                              <AlertCircle size={14} className="text-rose-500 flex-shrink-0 animate-pulse" />
                              {p.quantity} <span className="text-[10px] text-rose-400 font-bold uppercase tracking-widest">{p.unit}</span>
                            </div>
                            <span className="text-[9px] text-rose-450 font-black uppercase tracking-tight mt-0.5 whitespace-nowrap">
                              Kam! (Min: {p.minLimit ?? 10})
                            </span>
                          </div>
                        ) : (
                          <div className="font-mono text-xl font-black text-gray-900">
                              {p.quantity} <span className="text-[10px] text-gray-300 font-bold uppercase tracking-widest">{p.unit}</span>
                          </div>
                        )}
                        </td>
                        <td className="px-10 py-7">
                          <div className="flex flex-col">
                            <span className="font-black text-sm text-gray-900">{p.price ? `${p.price.toLocaleString()} so'm` : '--'}</span>
                            {p.price && (
                              <span className="text-[11px] font-bold text-emerald-600 font-mono">
                                ${((p.price) / usdRate).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-10 py-7 text-right">
                        <div className="flex items-center justify-end gap-3">
                            {p.status !== 'deleted' ? (
                                <>
                                <button 
                                  title="Tezkor sotuv (1 dona)" 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (p.quantity < 1) {
                                      alert("Omborda yetarli mahsulot yo'q!");
                                      return;
                                    }
                                    handleAction(p, 'chiqim', 1, p.price || 0, 0);
                                  }} 
                                  className="px-4 py-2.5 bg-amber-50 text-amber-600 border border-amber-100 rounded-2xl hover:bg-amber-600 hover:text-white hover:scale-102 hover:shadow-lg hover:shadow-amber-100 transition-all cursor-pointer flex items-center gap-1.5 font-bold text-xs shrink-0 duration-200"
                                >
                                  <Sparkles size={14} className="stroke-[3]" />
                                  <span>Tezkor Sotuv</span>
                                </button>
                                <button 
                                  title="Sotish (Chiqim)" 
                                  onClick={() => setActionModal({ open: true, product: p, type: 'chiqim' })} 
                                  className="px-4 py-2.5 bg-rose-50 text-rose-600 border border-rose-100 rounded-2xl hover:bg-rose-600 hover:text-white hover:scale-102 hover:shadow-lg hover:shadow-rose-100 transition-all cursor-pointer flex items-center gap-1.5 font-bold text-xs shrink-0 duration-200"
                                >
                                  <ArrowDown size={14} className="stroke-[3]" />
                                  <span>Sotuv</span>
                                </button>
                                <button 
                                  title="Qabul (Kirim)" 
                                  onClick={() => setActionModal({ open: true, product: p, type: 'kirim' })} 
                                  className="px-4 py-2.5 bg-blue-50 text-blue-600 border border-blue-100 rounded-2xl hover:bg-blue-600 hover:text-white hover:scale-102 hover:shadow-lg hover:shadow-blue-100 transition-all cursor-pointer flex items-center gap-1.5 font-bold text-xs shrink-0 duration-200"
                                >
                                  <ArrowUp size={14} className="stroke-[3]" />
                                  <span>Qabul</span>
                                </button>
                                <button 
                                  title="O'chirish" 
                                  onClick={() => handleDelete(p.id)} 
                                  className="p-3 text-gray-400 hover:text-rose-500 transition-colors cursor-pointer shrink-0"
                                >
                                  <Trash2 size={18} />
                                </button>
                                </>
                            ) : (
                                <div className="flex items-center gap-2">
                                    <button 
                                      title="Qaytarish" 
                                      onClick={() => {
                                        if (userRole !== 'admin') {
                                          alert("Kechirasiz, mahsulotni qaytarish uchun sizda 'Boshqaruvchi' (Admin) huquqi bo'lishi kerak!");
                                          return;
                                        }
                                        updateProductStatus(p.id, 'active');
                                      }} 
                                      className="p-3.5 bg-blue-50 text-blue-500 rounded-2xl hover:bg-blue-500 hover:text-white transition-all shadow-lg shadow-blue-100 cursor-pointer"
                                    >
                                      <RotateCcw size={18}/>
                                    </button>
                                    <button title="Butunlay o'chirish" onClick={() => handlePermanentDelete(p.id)} className="p-3.5 bg-rose-50 text-rose-600 rounded-2xl hover:bg-rose-500 hover:text-white transition-all shadow-lg shadow-rose-100 cursor-pointer"><Trash2 size={18}/></button>
                                </div>
                            )}
                        </div>
                        </td>
                    </tr>
                    ))}
                {filtered.length === 0 && (
                  <tr><td colSpan={5} className="px-10 py-32 text-center text-gray-300 italic font-serif text-lg">Bu yerda hech qanday ma'lumot yo'q...</td></tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          {totalProductPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 pb-2 border-t border-gray-100 mt-4 px-6">
              <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                Jami {filtered.length} ta mahsulotdan {Math.min(filtered.length, (productPage - 1) * ITEMS_PER_PAGE + 1)}-{Math.min(filtered.length, productPage * ITEMS_PER_PAGE)}-si ko'rinmoqda
              </span>
              <div className="flex items-center gap-1.5 font-mono">
                <button
                  type="button"
                  disabled={productPage === 1}
                  onClick={() => setProductPage(p => Math.max(1, p - 1))}
                  className="px-4 py-2 bg-white hover:bg-gray-50 border border-gray-150 rounded-xl font-bold text-xs uppercase tracking-wider text-gray-700 disabled:opacity-55 disabled:cursor-not-allowed transition-all cursor-pointer"
                >
                  Orqaga
                </button>
                <div className="px-3.5 py-1.5 bg-gray-50 border border-gray-150 rounded-xl text-xs font-black text-gray-800">
                  {productPage} / {totalProductPages}
                </div>
                <button
                  type="button"
                  disabled={productPage === totalProductPages}
                  onClick={() => setProductPage(p => Math.min(totalProductPages, p + 1))}
                  className="px-4 py-2 bg-white hover:bg-gray-50 border border-gray-150 rounded-xl font-bold text-xs uppercase tracking-wider text-gray-700 disabled:opacity-55 disabled:cursor-not-allowed transition-all cursor-pointer"
                >
                  Oldinga
                </button>
              </div>
            </div>
          )}
          </>
          )}
        </div>
      </main>

      <ProductModal 
        isOpen={open} 
        close={() => { setOpen(false); setPrefilledBarcode(''); }} 
        onAdd={handleAddProduct} 
        defaultCat={active} 
        onOpenScanner={(cb: any) => { setScannerCallback(() => cb); setScannerOpen(true); }}
        initialBarcode={prefilledBarcode}
        usdRate={usdRate}
      />
      <ActionModal isOpen={actionModal.open} close={() => setActionModal({ ...actionModal, open: false })} product={actionModal.product} type={actionModal.type} defaultQty={actionModal.defaultQty} onConfirm={handleAction} usdRate={usdRate} />
      <ProductDetailsModal isOpen={!!detailsProduct} close={() => setDetailsProduct(null)} product={detailsProduct} transactions={transactions} usdRate={usdRate} userRole={userRole} />
      <ConfirmModal 
        isOpen={!!confirmModal?.open} 
        close={() => setConfirmModal(null)} 
        title={confirmModal?.title || ''} 
        message={confirmModal?.message || ''} 
        actionLabel={confirmModal?.actionLabel} 
        onConfirm={confirmModal?.onConfirm || (() => {})} 
      />
      <AuthErrorModal 
        isOpen={!!authError} 
        close={() => setAuthError(null)} 
        title={authError?.title || ''} 
        message={authError?.message || ''} 
        suggestion={authError?.suggestion || ''} 
        onRetry={() => {
          setAuthError(null);
          handleGoogleSignIn();
        }}
      />
      <BarcodeScannerModal 
        isOpen={scannerOpen} 
        onClose={() => { setScannerOpen(false); setScannerCallback(null); }} 
        onScan={(code) => {
          if (scannerCallback) {
            scannerCallback(code);
            setScannerCallback(null);
          } else {
            const matched = products.find(p => p.barcode === code && p.status === 'active');
            if (matched) {
              if (isQuickSaleMode) {
                setScannerOpen(false);
                playSuccessfulBeep();
                if (matched.quantity < 1) {
                  alert("Omborda yetarli mahsulot yo'q!");
                } else {
                  handleAction(matched, 'chiqim', 1, matched.price || 0, 0);
                }
              } else {
                setScannedHardwareModal({
                  open: true,
                  barcode: code,
                  product: matched
                });
              }
            } else {
              // Not found: immediately redirect/open Add Product Modal
              setPrefilledBarcode(code);
              setOpen(true);
            }
          }
        }} 
        products={products} 
      />
      <HardwareScannerOverlay 
        isOpen={!!scannedHardwareModal?.open} 
        barcode={scannedHardwareModal?.barcode || ''} 
        product={scannedHardwareModal?.product || null} 
        allProducts={products}
        onClose={() => setScannedHardwareModal(null)}
        onKirim={(p) => setActionModal({ open: true, product: p, type: 'kirim' })}
        onChiqim={(p) => setActionModal({ open: true, product: p, type: 'chiqim' })}
        onAddNewProduct={(code) => {
          setPrefilledBarcode(code);
          setOpen(true);
        }}
        onBindBarcode={async (productId, code) => {
          try {
            await bindBarcodeToProduct(productId, code);
          } catch (e: any) {
            alert("Biriktirishda xatolik: " + e.message);
          }
        }}
      />
      {user && (
        <div className="fixed bottom-8 left-8 z-40 md:hidden">
          <button 
            onClick={() => setOpen(true)}
            className="w-16 h-16 bg-black text-emerald-400 rounded-full flex items-center justify-center shadow-3xl border-2 border-slate-900 active:scale-95 duration-150 transition-all cursor-pointer relative"
            title="Yangi mahsulot qo'shish"
          >
            <Plus size={28} />
          </button>
        </div>
      )}
      <ReceiptModal 
        isOpen={!!selectedReceiptTx} 
        onClose={() => setSelectedReceiptTx(null)} 
        tx={selectedReceiptTx} 
        usdRate={usdRate} 
      />
      <AIAssistantWidget products={products} transactions={transactions} user={user} usdRate={usdRate} activeView={active} />

      {/* Dynamic Slide-in Toast Notifications */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl border backdrop-blur-md max-w-sm w-[90%] text-xs md:text-sm font-semibold transition-all ${
              toast.type === 'success' 
                ? 'bg-emerald-50/95 dark:bg-emerald-950/95 border-emerald-100 dark:border-emerald-900 text-emerald-800 dark:text-emerald-200 shadow-emerald-100 dark:shadow-none' 
                : toast.type === 'error'
                ? 'bg-rose-50/95 dark:bg-rose-950/95 border-rose-100 dark:border-rose-900 text-rose-800 dark:text-rose-200 shadow-rose-100 dark:shadow-none'
                : 'bg-slate-900/95 dark:bg-slate-800/95 border-slate-800 dark:border-slate-700 text-white shadow-slate-950/40'
            }`}
          >
            <div className={`flex-shrink-0 w-2 h-2 rounded-full ${
              toast.type === 'success' ? 'bg-emerald-500 animate-ping' : toast.type === 'error' ? 'bg-rose-500 animate-ping' : 'bg-sky-500'
            }`} />
            <span className="flex-1">{toast.message}</span>
            <button onClick={() => setToast(null)} className="text-gray-400 hover:text-gray-650 dark:hover:text-gray-200 transition-colors ml-2 cursor-pointer">
              <X size={14} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
