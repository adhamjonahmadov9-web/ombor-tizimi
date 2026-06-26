import React, { useState } from 'react';
import { motion } from 'motion/react';
import { QrCode, X, ArrowUpRight, ArrowDownLeft, Plus, Link, Check, Search } from 'lucide-react';

interface Product {
  id: string;
  name: string;
  category: string;
  subcategory?: string;
  quantity: number;
  unit: string;
  price?: number;
  color?: string;
  barcode?: string;
  status?: string;
  imageUrl?: string;
}

interface HardwareScannerOverlayProps {
  isOpen: boolean;
  barcode: string;
  product: Product | null;
  onClose: () => void;
  onKirim: (product: Product) => void;
  onChiqim: (product: Product) => void;
  onAddNewProduct: (barcode: string) => void;
  allProducts: Product[];
  onBindBarcode: (productId: string, barcode: string) => Promise<void>;
}

export function HardwareScannerOverlay({
  isOpen,
  barcode,
  product,
  onClose,
  onKirim,
  onChiqim,
  onAddNewProduct,
  allProducts,
  onBindBarcode
}: HardwareScannerOverlayProps) {
  const [bindSearch, setBindSearch] = useState('');
  const [isBinding, setIsBinding] = useState(false);
  const [bindSuccess, setBindSuccess] = useState(false);

  if (!isOpen) return null;

  // Filter products without barcode to suggest linking
  const linkableProducts = allProducts.filter(p => 
    !p.barcode && 
    p.status !== 'deleted' && 
    p.name.toLowerCase().includes(bindSearch.toLowerCase())
  );

  const handleLinkProduct = async (productToBind: Product) => {
    setIsBinding(true);
    try {
      await onBindBarcode(productToBind.id, barcode);
      setBindSuccess(true);
      setTimeout(() => {
        setBindSuccess(false);
        onClose();
      }, 1500);
    } catch (err) {
      alert("Biriktirishda xatolik yuz berdi");
    } finally {
      setIsBinding(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[220] flex items-center justify-center p-4 bg-black/85 backdrop-blur-lg">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }} 
        animate={{ scale: 1, opacity: 1 }} 
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-slate-900 border border-slate-800 text-white w-full max-w-xl rounded-[2.5rem] p-6 md:p-8 shadow-[0_0_50px_rgba(16,185,129,0.15)] overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Terminal Header */}
        <div className="flex items-center justify-between pb-5 border-b border-slate-800 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-2xl animate-pulse">
              <QrCode size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <h2 className="text-lg font-black tracking-tight text-white uppercase font-mono">Tashqi Skaner Rejimi</h2>
              </div>
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-0.5">Hardware / USB barcode detected</p>
            </div>
          </div>
          <button 
            type="button"
            onClick={onClose} 
            className="p-2 hover:bg-slate-800 rounded-full text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Outer Frame View */}
        <div className="flex-1 overflow-y-auto py-6 space-y-6 no-scrollbar">
          {/* Decoded code visualization */}
          <div className="p-5 bg-slate-950 border border-emerald-500/10 rounded-3xl text-center space-y-2">
            <div className="text-slate-500 select-none font-mono text-sm tracking-[0.25em] h-5 overflow-hidden">
              █║▌│█│║▌║││█║▌║▌║  SCAN OK  █║▌│█│║
            </div>
            <p className="text-emerald-400 font-mono font-black text-3xl tracking-wider select-text select-all">{barcode}</p>
            <span className="text-[9px] font-black uppercase text-slate-400 tracking-widest bg-slate-900/55 border border-slate-800 px-3 py-1 rounded-full inline-block">
              Skanerlangan shtrixkod kodi
            </span>
          </div>

          {/* SUCCESS MATCH STATE */}
          {product ? (
            <div className="space-y-6">
              <div className="p-6 bg-slate-950/40 border border-slate-800 rounded-3xl space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[9px] font-black text-gray-500 uppercase tracking-widest font-mono">Tovar Aniqlandi</span>
                    <h3 className="text-2xl font-black text-white leading-tight mt-1">{product.name}</h3>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-[10px] font-black uppercase tracking-widest bg-slate-800 px-2.5 py-1 rounded-md text-slate-400">
                        {product.category}
                      </span>
                      {product.color && (
                        <span className="text-[10px] font-black uppercase tracking-widest bg-slate-800/50 px-2.5 py-1 rounded-md text-emerald-400 flex items-center gap-1.5 border border-slate-800">
                          <span 
                            className="w-2.5 h-2.5 rounded-full inline-block" 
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
                          {product.color}
                        </span>
                      )}
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <span className="text-[9px] font-black text-gray-500 uppercase tracking-widest font-mono block">Joriy Zaxira</span>
                    <span className="text-2xl font-black text-white block mt-1">{product.quantity} <span className="text-xs text-slate-400 font-bold">{product.unit}</span></span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800/80 grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-[9px] font-black text-gray-500 uppercase tracking-widest font-mono block">Ombor Narxi</span>
                    <span className="text-lg font-black text-slate-200 mt-1 block">{product.price?.toLocaleString() || 0} UZS</span>
                  </div>
                  <div>
                    <span className="text-[9px] font-black text-gray-500 uppercase tracking-widest font-mono block">Jami Qiymat</span>
                    <span className="text-lg font-black text-blue-400 mt-1 block">{((product.price || 0) * product.quantity).toLocaleString()} UZS</span>
                  </div>
                </div>
              </div>

              {/* Big POS Fast Actions */}
              <div className="space-y-3">
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1 block font-mono">Tezkor Amallar // Instant Buttons</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <button 
                    onClick={() => { onKirim(product); onClose(); }} 
                    className="flex items-center justify-between p-5 bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-white rounded-3xl transition-all shadow-xl shadow-emerald-950/20 cursor-pointer font-black border border-emerald-400/20 group"
                  >
                    <div className="text-left">
                      <h4 className="text-sm font-black uppercase tracking-wider">OMBORGA KIRIM</h4>
                      <p className="text-[10px] text-emerald-100 font-bold mt-0.5">Zaxira sonini ko'paytirish [ + ]</p>
                    </div>
                    <ArrowUpRight size={22} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                  </button>

                  <button 
                    onClick={() => { onChiqim(product); onClose(); }} 
                    className="flex items-center justify-between p-5 bg-rose-500 hover:bg-rose-600 active:scale-95 text-white rounded-3xl transition-all shadow-xl shadow-rose-950/20 cursor-pointer font-black border border-rose-400/20 group"
                  >
                    <div className="text-left">
                      <h4 className="text-sm font-black uppercase tracking-wider">CHIQIM / SOTUV</h4>
                      <p className="text-[10px] text-rose-100 font-bold mt-0.5">Zaxirani sotish yoki kamaytirish [ - ]</p>
                    </div>
                    <ArrowDownLeft size={22} className="group-hover:-translate-x-1 group-hover:translate-y-1 transition-transform" />
                  </button>
                </div>
              </div>

              <p className="text-[10px] font-bold text-center text-slate-500 select-none">
                Maslahat: Kirim uchun klaviaturada <span className="text-slate-400 underline">+</span>, Chiqim uchun esa <span className="text-slate-400 underline">-</span> tugmalarini bosish ham mumkin!
              </p>
            </div>
          ) : (
            /* NO MATCH FOUND */
            <div className="space-y-6">
              {bindSuccess ? (
                <div className="py-12 text-center space-y-4 bg-emerald-500/10 border border-emerald-500/20 rounded-3xl animate-in zoom-in-95 duration-200">
                  <div className="w-16 h-16 bg-emerald-500 text-white rounded-full flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/20">
                    <Check size={32} />
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-emerald-400">Barcode Biriktirildi!</h3>
                    <p className="text-xs text-emerald-200/70 max-w-xs mx-auto mt-1 font-semibold">Tizimga yangi shtrixkod muvaffaqiyatli bog'landi va ombor yangilandi.</p>
                  </div>
                </div>
              ) : (
                <>
                  <div className="p-6 bg-slate-950/50 border border-dashed border-slate-800 rounded-3xl text-center space-y-4">
                    <p className="text-xs text-slate-400 font-bold max-w-sm mx-auto">
                      Ushbu shtrixkodli mahsulot topilmadi. Siz darhol yangi tovar yaratishingiz yoki ushbu kodni mavjud tovarlardan birortasiga biriktira olasiz.
                    </p>
                    
                    <button 
                      onClick={() => { onAddNewProduct(barcode); onClose(); }}
                      className="inline-flex items-center gap-2 px-6 py-4 bg-white text-black hover:bg-gray-100 active:scale-95 rounded-2xl text-xs font-black uppercase tracking-widest transition-all cursor-pointer font-sans shadow-lg"
                    >
                      <Plus size={16} />
                      Yangi Mahsulot Yaratish
                    </button>
                  </div>

                  {/* Bind Barcode to Existing Stock Items Drawer */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 text-xs font-mono font-black text-slate-400 uppercase tracking-widest">
                      <Link size={14} className="text-sky-400" />
                      <span>Mavjud tovarlardan biriga biriktirish</span>
                    </div>

                    {/* Search inside bind options */}
                    <div className="relative group">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-white transition-colors" size={16} />
                      <input 
                        className="w-full pl-11 pr-4 py-3 bg-slate-950 border border-slate-850 rounded-2xl outline-none focus:border-slate-700 text-xs font-bold text-white transition-all placeholder:text-slate-600" 
                        placeholder="Shtrixkodi yo'q tovarni izlash..." 
                        value={bindSearch}
                        onChange={e => setBindSearch(e.target.value)}
                      />
                    </div>

                    <div className="border border-slate-850 bg-slate-950/40 rounded-3xl max-h-[220px] overflow-y-auto divide-y divide-slate-850">
                      {linkableProducts.length === 0 ? (
                        <div className="p-8 text-center text-slate-600 font-bold italic text-xs">
                          {bindSearch ? "Mezon bo'yicha shtrixkodi yo'q tovar topilmadi" : "Shtrixkodi bo'lmagan to'g'ri tovarlar mavjud emas."}
                        </div>
                      ) : (
                        linkableProducts.map(p => (
                          <div key={p.id} className="p-4 flex items-center justify-between hover:bg-slate-900/50 transition-colors">
                            <div className="truncate pr-3">
                              <p className="text-xs font-black text-slate-200 truncate">{p.name}</p>
                              <span className="text-[9px] font-black text-slate-500 font-mono uppercase tracking-wider">{p.category} • Zaxira: {p.quantity} {p.unit}</span>
                            </div>
                            <button
                              disabled={isBinding}
                              onClick={() => handleLinkProduct(p)}
                              className="px-3 py-2 bg-blue-600/10 hover:bg-blue-600 border border-blue-500/20 hover:border-blue-500 rounded-xl text-[10px] font-black uppercase text-blue-400 hover:text-white transition-all cursor-pointer flex items-center gap-1.5"
                            >
                              <Link size={11} /> Biriktir
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
