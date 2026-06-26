import React, { useEffect, useRef, useState } from 'react';
import { Camera, X, QrCode, Sparkles, Wand2, RefreshCw } from 'lucide-react';
import { motion } from 'motion/react';
import { Html5Qrcode } from 'html5-qrcode';

interface BarcodeScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScan: (barcode: string) => void;
  products: any[];
}

export function BarcodeScannerModal({ isOpen, onClose, onScan, products }: BarcodeScannerModalProps) {
  const [hasCamera, setHasCamera] = useState<boolean | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [manualInput, setManualInput] = useState('');
  const [scannerError, setScannerError] = useState<string | null>(null);
  const html5QrcodeRef = useRef<Html5Qrcode | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Filter products that have barcodes defined
  const productsWithBarcodes = products.filter(p => p.barcode && p.status === 'active');

  const playBeep = () => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1000, ctx.currentTime); // classic "tit" beep sound
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.1); // beep for 100ms
    } catch (err) {
      console.warn("Audio Context Error:", err);
    }
  };

  // Focus input on open so external scanners work instantly
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 500);
    }
  }, [isOpen]);

  // Handle active camera scanning with html5-qrcode
  useEffect(() => {
    if (!isOpen) {
      stopCameraScanner();
      return;
    }

    // Short delay to let the modal animate and render the DOM element before initializing the scanner
    const timer = setTimeout(() => {
      startCameraScanner();
    }, 400);

    return () => {
      clearTimeout(timer);
      stopCameraScanner();
    };
  }, [isOpen]);

  const startCameraScanner = async () => {
    try {
      setScannerError(null);
      // Clean up previous instance if any
      if (html5QrcodeRef.current) {
        await stopCameraScanner();
      }

      const scannerElement = document.getElementById('camera-reader');
      if (!scannerElement) {
        console.warn("Reader DOM element not found yet.");
        return;
      }

      const html5Qrcode = new Html5Qrcode('camera-reader');
      html5QrcodeRef.current = html5Qrcode;

      await html5Qrcode.start(
        { facingMode: 'environment' }, // Default to back camera
        {
          fps: 15,
          qrbox: (width, height) => {
            // Adaptive bounding box
            const size = Math.min(width, height) * 0.7;
            return { width: size, height: size };
          },
          aspectRatio: 1.777778 // 16:9
        },
        (decodedText) => {
          // Success callback
          playBeep();
          onScan(decodedText);
          onClose();
        },
        (errorMessage) => {
          // Silent - too verbose during active frames
        }
      );

      setCameraActive(true);
      setHasCamera(true);
    } catch (err: any) {
      console.warn("Camera init failed:", err);
      setHasCamera(false);
      setScannerError(err.message || "Kameraga ulanishda xatolik yuz berdi");
    }
  };

  const stopCameraScanner = async () => {
    try {
      if (html5QrcodeRef.current) {
        if (html5QrcodeRef.current.isScanning) {
          await html5QrcodeRef.current.stop();
        }
        html5QrcodeRef.current = null;
      }
    } catch (err) {
      console.warn("Failed to stop scanner:", err);
    }
    setCameraActive(false);
  };

  const handleScanSuccess = (code: string) => {
    playBeep();
    onScan(code);
    onClose();
  };

  const generateDemoBarcode = () => {
    // Generate a beautiful demo EAN barcode
    const digits = '4006' + Math.floor(10000000 + Math.random() * 90000000);
    setManualInput(digits);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/70 backdrop-blur-md">
      <motion.div 
        initial={{ scale: 0.95, opacity: 0 }} 
        animate={{ scale: 1, opacity: 1 }} 
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-white w-full max-w-lg rounded-[2.5rem] p-6 md:p-8 shadow-3xl max-h-[90vh] flex flex-col overflow-hidden text-black"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-gray-100 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-emerald-50 text-emerald-500 rounded-2xl animate-pulse">
              <QrCode size={20} />
            </div>
            <div>
              <h2 className="text-xl font-black tracking-tight">Kamera Skaneri (QR & Shtrix)</h2>
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Telefon kamerasi orqali real vaqtda skanerlash</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2.5 hover:bg-gray-100 rounded-full text-gray-400 transition-colors cursor-pointer">
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto py-6 space-y-6 no-scrollbar">
          {/* Camera Frame Viewport */}
          <div className="relative aspect-video w-full bg-slate-950 rounded-3xl overflow-hidden shadow-inner flex items-center justify-center border border-slate-800">
            {/* The Target Node for html5-qrcode */}
            <div id="camera-reader" className="absolute inset-0 w-full h-full object-cover [&>video]:object-cover [&>video]:w-full [&>video]:h-full" />

            {/* Glowing Laser scanning line overlay */}
            {cameraActive && (
              <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-6 z-10">
                {/* Corners decorative markers */}
                <div className="flex justify-between w-full">
                  <div className="w-6 h-6 border-t-4 border-l-4 border-emerald-400 rounded-tl-md"></div>
                  <div className="w-6 h-6 border-t-4 border-r-4 border-emerald-400 rounded-tr-md"></div>
                </div>
                
                {/* Glowing thin Red scan line sweeping vertically */}
                <div className="w-full h-0.5 bg-red-500 shadow-[0_0_12px_#f43f5e] animate-bounce my-auto"></div>
                
                <div className="flex justify-between w-full">
                  <div className="w-6 h-6 border-b-4 border-l-4 border-emerald-400 rounded-bl-md"></div>
                  <div className="w-6 h-6 border-b-4 border-r-4 border-emerald-400 rounded-tr-md"></div>
                </div>
              </div>
            )}

            {!cameraActive && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-3 bg-slate-900 z-20">
                <div className="p-4 bg-slate-850 rounded-full text-slate-400 animate-pulse">
                  <Camera size={32} />
                </div>
                <p className="text-xs font-bold text-slate-400 max-w-xs mx-auto">
                  {hasCamera === false 
                    ? "Kameraga ulanish imkoni bo'lmadi yoki taqiqlandi. Quyida qo'lda kiriting yoki kamerani qayta yuklang." 
                    : "Kamera skaneri faollashtirilmoqda..."}
                </p>
                {scannerError && (
                  <p className="text-[10px] text-rose-400 font-mono italic max-w-xs">{scannerError}</p>
                )}
                <button 
                  onClick={startCameraScanner}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <RefreshCw size={12} /> Kamerani qayta yuklash
                </button>
              </div>
            )}
          </div>

          {/* Form for manual input or physical scan keyboard emulator */}
          <form 
            onSubmit={e => { e.preventDefault(); if (manualInput.trim()) handleScanSuccess(manualInput.trim()); }} 
            className="space-y-3"
          >
            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 block">
              Shtrixkod kodi (Yoki tashqi skaner kiritishi)
            </label>
            <div className="flex gap-3">
              <input 
                ref={inputRef}
                type="text"
                placeholder="Kod kodi..." 
                value={manualInput} 
                onChange={e => setManualInput(e.target.value)}
                className="flex-1 px-5 py-4 bg-gray-50 rounded-2xl outline-none font-bold border-2 border-transparent focus:border-black text-sm text-black"
              />
              <button 
                type="submit" 
                disabled={!manualInput.trim()}
                className="px-6 py-4 bg-black hover:bg-zinc-800 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg hover:scale-102 active:scale-98 transition-all disabled:opacity-40 cursor-pointer"
              >
                Kirish
              </button>
            </div>
          </form>

          {/* Real Demo Simulation Helper */}
          <div className="p-5 bg-gradient-to-br from-emerald-500/5 to-teal-500/5 border border-emerald-500/10 rounded-3xl space-y-3">
            <div className="flex items-center gap-2 text-xs font-black text-emerald-600 uppercase tracking-wider">
              <Sparkles size={14} />
              <span>{"Skanerni Sinab ko'rish"}</span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed font-semibold">
              Ekranda real vaqtda skanerlashni simulyatsiya qilish uchun yangi kod yoki ombordagi mavjud shtrixkodlardan birni darhol kiriting:
            </p>
            <div className="flex gap-2 flex-wrap">
              <button 
                type="button"
                onClick={generateDemoBarcode} 
                className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-600 border border-emerald-100 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Wand2 size={12} />
                Yangi mock kod
              </button>
            </div>
          </div>

          {/* Existing Barcoded items list in stock */}
          {productsWithBarcodes.length > 0 && (
            <div className="space-y-3">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 block">
                Zaxiradagi shtrixkodli tovarlar ({productsWithBarcodes.length} ta)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {productsWithBarcodes.slice(0, 10).map(p => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleScanSuccess(p.barcode)}
                    className="p-3.5 bg-gray-50 hover:bg-black hover:text-white rounded-2xl flex items-center justify-between text-left transition-all border border-gray-100 font-bold cursor-pointer group"
                  >
                    <div className="truncate pr-2">
                      <p className="truncate text-black group-hover:text-white font-black">{p.name}</p>
                      <span className="text-[10px] font-bold text-gray-400 font-mono italic">{p.barcode}</span>
                    </div>
                    <span className="text-[10px] font-black uppercase bg-white group-hover:bg-slate-800 border group-hover:border-slate-700 px-2 py-1 rounded-lg">
                      Skanerlash
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
