import React, { useState, useEffect, useRef } from 'react';
import { 
  Bot, 
  X, 
  Mic, 
  MicOff, 
  Send, 
  Volume2, 
  VolumeX, 
  Sparkles, 
  Check, 
  Loader2,
  HelpCircle,
  Search,
  PlusCircle,
  ShoppingBag,
  ArrowRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { recordSaleOrStock, addProduct } from '../lib/inventoryService';

interface AIAssistantWidgetProps {
  products: any[];
  transactions: any[];
  user: any;
  usdRate: number;
  activeView: string;
}

// Beautiful Animated SoundWave Component for active speech or AI calculation
const SoundWave = () => (
  <div className="flex items-center gap-1.5 h-6 px-2.5 bg-emerald-500/15 rounded-xl border border-emerald-400/20">
    <motion.div className="w-[3px] bg-emerald-400 rounded-full" animate={{ height: [6, 16, 6] }} transition={{ repeat: Infinity, duration: 0.6, ease: "easeInOut" }} />
    <motion.div className="w-[3px] bg-emerald-400 rounded-full" animate={{ height: [10, 22, 10] }} transition={{ repeat: Infinity, duration: 0.8, ease: "easeInOut", delay: 0.1 }} />
    <motion.div className="w-[3px] bg-emerald-400 rounded-full" animate={{ height: [4, 12, 4] }} transition={{ repeat: Infinity, duration: 0.5, ease: "easeInOut", delay: 0.2 }} />
    <motion.div className="w-[3px] bg-emerald-400 rounded-full" animate={{ height: [8, 18, 8] }} transition={{ repeat: Infinity, duration: 0.7, ease: "easeInOut", delay: 0.15 }} />
    <motion.div className="w-[3px] bg-emerald-400 rounded-full" animate={{ height: [6, 12, 6] }} transition={{ repeat: Infinity, duration: 0.6, ease: "easeInOut", delay: 0.3 }} />
  </div>
);

export function AIAssistantWidget({ products, transactions, user, usdRate, activeView }: AIAssistantWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'guide'>('chat');
  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false); // Default TTS: OFF (safe fallback inside sandboxed iframe)
  const [isLoading, setIsLoading] = useState(false);
  const [autoSend, setAutoSend] = useState(true);
  const autoSendRef = useRef(autoSend);

  const [messages, setMessages] = useState<any[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: "Assalomu alaykum! Men Universal Ombor AI yordamchisiman. Kiyim-kechak va market zaxiralarini tekshirib bera olaman, sotilgan tovarlarni avtomatik hisobdan chiqarib, yangi tovarlarni tizimga yarata olaman. Nimani bajarish kerak?",
      time: new Date()
    }
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const getCategoryLabel = (cat: string) => {
    switch (cat) {
      case 'clothing': return 'Kiyim';
      case 'market': return 'Market';
      case 'accessories': return 'Aksessuar';
      case 'furniture': return 'Mebel';
      case 'fabric': return 'Matolar';
      default: return cat;
    }
  };

  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case 'clothing': return 'bg-blue-50 text-blue-600 dark:bg-blue-950/45 dark:text-blue-300';
      case 'market': return 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/45 dark:text-emerald-300';
      case 'accessories': return 'bg-purple-50 text-purple-600 dark:bg-purple-950/45 dark:text-purple-300';
      case 'furniture': return 'bg-amber-50 text-amber-600 dark:bg-amber-950/45 dark:text-amber-300';
      case 'fabric': return 'bg-pink-50 text-pink-600 dark:bg-pink-950/45 dark:text-pink-300';
      default: return 'bg-slate-50 text-slate-600 dark:bg-slate-900 dark:text-slate-300';
    }
  };

  const handleProductAction = (actionType: 'sotish' | 'kirim', productName: string) => {
    if (actionType === 'sotish') {
      setInput(`1ta ${productName} sotildi`);
    } else {
      setInput(`${productName}ga 10ta qo'sh`);
    }
    // Automatically focus the input field so they can adjust the quantity or hit send
    setTimeout(() => {
      inputRef.current?.focus();
    }, 100);
  };

  // Sync autoSend state with its ref to avoid stale closures in callbacks
  useEffect(() => {
    autoSendRef.current = autoSend;
  }, [autoSend]);

  // Initialize Speech Recognition
  useEffect(() => {
    try {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const rec = new SpeechRecognition();
        rec.continuous = false;
        rec.lang = 'uz-UZ'; // Language: Uzbek
        rec.interimResults = true; // Use interim results for real-time visual typing!
        rec.maxAlternatives = 1;

        rec.onstart = () => {
          setIsListening(true);
          rec.latestTranscript = '';
        };

        rec.onresult = (event: any) => {
          let interimTranscript = '';
          let finalTranscript = '';

          if (event && event.results) {
            for (let i = event.resultIndex || 0; i < event.results.length; ++i) {
              const result = event.results[i];
              if (result && result[0]) {
                if (result.isFinal) {
                  finalTranscript += result[0].transcript;
                } else {
                  interimTranscript += result[0].transcript;
                }
              }
            }
          }

          const text = finalTranscript || interimTranscript;
          if (text) {
            setInput(text);
            rec.latestTranscript = text;
          }
        };

        rec.onerror = (e: any) => {
          console.error("Speech Recognition Error:", e);
          setIsListening(false);
        };

        rec.onend = () => {
          setIsListening(false);
          // Delay slightly to ensure state is set correctly, then send if autoSend is ON
          setTimeout(() => {
            const textToSend = rec.latestTranscript || '';
            if (textToSend.trim() && autoSendRef.current) {
              sendMessage(textToSend);
              rec.latestTranscript = '';
            }
          }, 200);
        };

        recognitionRef.current = rec;
      }
    } catch (e) {
      console.warn("Speech recognition initialization blocked by browser safety/iframe sandboxing:", e);
    }
  }, []);

  // Scroll to bottom on updates
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Voice synthesis (Uzbek/Turkish/English standard translation fallback)
  const safeCancelSpeech = () => {
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    } catch (e) {
      console.warn("speechSynthesis.cancel failed safely:", e);
    }
  };

  const speakText = (text: string) => {
    try {
      if (!isSpeaking) return;
      if (typeof window === 'undefined') return;
      
      let hasSynth = false;
      try {
        hasSynth = 'speechSynthesis' in window && !!window.speechSynthesis;
      } catch (e) {
        console.warn("speechSynthesis check failed:", e);
      }
      if (!hasSynth) return;

      const synth = window.speechSynthesis;
      safeCancelSpeech();
      const utterance = new SpeechSynthesisUtterance(text);
      
      let voices: SpeechSynthesisVoice[] = [];
      try {
        voices = synth.getVoices() || [];
      } catch (e) {
        console.warn("Failed to getVoices:", e);
      }
      
      // Look for Uzbek or close match Turkish language for best phonetic Uzbek reading
      const matchedVoice = voices.find(v => v.lang.startsWith('uz') || v.lang.startsWith('tr'));
      if (matchedVoice) {
        utterance.voice = matchedVoice;
      } else {
        utterance.lang = 'uz-UZ';
      }
      utterance.rate = 1.0;
      synth.speak(utterance);
    } catch (err) {
      console.warn("Speech Synthesis Error:", err);
    }
  };

  const toggleListening = () => {
    if (!recognitionRef.current) {
      setMessages(prev => [
        ...prev,
        {
          id: String(Date.now()),
          role: 'assistant',
          text: "⚠️ Sizning brauzeringizda ovozli nutqni aniqlash (Speech Recognition) texnologiyasi qo'llab-quvvatlanmaydi.",
          time: new Date()
        }
      ]);
      return;
    }
    if (isListening) {
      try {
        recognitionRef.current.stop();
      } catch (err) {
        console.warn("Speech recognition stop error:", err);
        setIsListening(false);
      }
    } else {
      try {
        safeCancelSpeech();
        if (recognitionRef.current) {
          recognitionRef.current.latestTranscript = '';
        }
        recognitionRef.current.start();
      } catch (err) {
        console.warn("Speech recognition start error:", err);
        setMessages(prev => [
          ...prev,
          {
            id: String(Date.now()),
            role: 'assistant',
            text: "⚠️ Mikrofondan foydalanishga ruxsat berilmagan, taqiqlangan yoki bu brauzerda cheklangan.",
            time: new Date()
          }
        ]);
        setIsListening(false);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    sendMessage(input);
  };

  const sendMessage = async (promptText: string) => {
    const userMsgId = String(Date.now());
    setMessages(prev => [...prev, { id: userMsgId, role: 'user', text: promptText, time: new Date() }]);
    setInput('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/gemini/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: promptText, products, transactions, usdRate, activeView })
      });

      if (!res.ok) {
        throw new Error(`Server returned error status: ${res.status}`);
      }

      const data = await res.json();
      const botReply = data.reply || "Tushunarsiz so'rov keldi.";

      let statusInfo: string | null = null;

      // Handle structured database actions returned from Gemini secure reasoning
      if (data.action) {
        if (!user) {
          statusInfo = "⚠️ Amaliyot bajarilmadi: Sun'iy intellekt orqali omborni o'zgartirish (kirim/chiqim/yozish) uchun iltimos yuqoridagi 'Kirish' tugmasi orqali tizimga kiring!";
        } else {
          const { type, productId, productName, category, quantity, price, discount } = data.action;
          
          if (type === 'create') {
            // Creating a new product
            await addProduct({
              name: productName,
              category: category,
              quantity: quantity,
              price: price,
              unit: 'dona',
              subcategory: '',
              color: ''
            });
            statusInfo = `YANGI MAHSULOT YARATILDI: Jami ${quantity} ta ${productName} (Narxi: ${price.toLocaleString()} so'm) '${category}' bo'limga qo'shildi!`;
          } else {
          // Find existing product inside client list to get current count state
          let targetProd = products.find(p => p && p.id === productId && p.status === 'active');
          if (!targetProd && productId !== 'new') {
            // 1. Direct match check by barcode/QR code string if productName holds a barcode
            if (productName) {
              targetProd = products.find(p => p && p.status === 'active' && p.barcode && String(p.barcode).toLowerCase() === String(productName).toLowerCase());
            }
            
            // 2. Scan the original prompt for qr / barcode / shtrixkod words to map to local codes
            if (!targetProd && promptText) {
              const cleanedPrompt = String(promptText).toLowerCase().replace(/[^a-z0-9\s]/g, ' ');
              const match = cleanedPrompt.match(/(?:qr|shtrixkod|kod)\s+([a-zA-Z0-9]+)/);
              if (match && match[1]) {
                const searchBarcode = match[1];
                targetProd = products.find(p => p && p.status === 'active' && p.barcode && String(p.barcode).toLowerCase() === String(searchBarcode).toLowerCase());
              }
            }
            
            // 3. Fuzzy lookup by name as fallback
            if (!targetProd) {
              targetProd = products.find(p => p && p.status === 'active' && p.name && String(p.name).toLowerCase().includes(String(productName || '').toLowerCase()));
            }
          }

          if (!targetProd) {
            statusInfo = `Xatolik: '${productName}' nomli faol mahsulot topilmadi!`;
          } else if (type === 'chiqim' && targetProd.quantity < quantity) {
            statusInfo = `Sotuv rad etildi! Omborda faqatgina ${targetProd.quantity} dona qolgan!`;
          } else {
            // Record sale or arrival directly in Firestore
            await recordSaleOrStock(targetProd.id, targetProd.name, targetProd.category, type, quantity, price, discount);
            statusInfo = `OMBOR YANGILANDI: ${quantity} ta '${targetProd.name}' muvaffaqiyatli ${type === 'kirim' ? 'kirim qilindi' : 'sotildi'}.`;
          }
        }
      }
    }

      setMessages(prev => [
        ...prev,
        { 
          id: String(Date.now() + 2), 
          role: 'assistant', 
          text: botReply, 
          actionStatus: statusInfo,
          matchedProducts: (() => {
            let matchedProds: any[] = [];
            const lowercasePrompt = promptText.toLowerCase();

            const cleanPromptForSearch = (prompt: string): string[] => {
              const lowercase = prompt.toLowerCase();
              const wordsToRemove = [
                'top', 'topib', 'ber', 'menga', "ko'rsat", 'korsat', "ro'yxat", 'royxat', 'list', 'qidir', 'izla', 'bormi', 'bor', 'nechta', 'qancha', 'qoldi', 'ombordagi', 'omborda', 'mahsulot', 'mahsulotlar', 'tovar', 'tovarlar', 'show', 'find', 'list', 'search', 'any', 'all', 'the', 'please', 'iltimos', 'yordamchi', 'aytib', 'yozib', 'rasmini', 'narxini'
              ];
              
              let cleaned = lowercase;
              wordsToRemove.forEach(word => {
                cleaned = cleaned.replace(new RegExp(`\\b${word}\\b`, 'g'), ' ');
              });
              
              cleaned = cleaned.replace(/[^a-z0-9\s]/g, ' ');
              return cleaned.split(/\s+/).filter(w => w.trim().length > 1);
            };

            const isSearchOrListQuery = (prompt: string): boolean => {
              const lowercase = prompt.toLowerCase();
              const searchKeywords = [
                'top', "ko'rsat", 'korsat', "ro'yxat", 'royxat', 'list', 'qidir', 'izla', 'bormi', 'bor', 'nechta', 'qancha',
                'find', 'show', 'search', 'display'
              ];
              return searchKeywords.some(keyword => lowercase.includes(keyword));
            };

            if (isSearchOrListQuery(promptText)) {
              const isAllQuery = lowercasePrompt.includes('barcha') || lowercasePrompt.includes('hamma') || lowercasePrompt.includes('all') || lowercasePrompt.includes('everything') || lowercasePrompt.includes("ro'yxat") || lowercasePrompt.includes('royxat') || lowercasePrompt.includes('list');

              if (isAllQuery) {
                matchedProds = products.filter(p => p.status === 'active');
              } else {
                const keywords = cleanPromptForSearch(promptText);
                if (keywords.length > 0) {
                  matchedProds = products.filter(p => {
                    if (!p || p.status !== 'active') return false;
                    
                    const nameLower = String(p.name || '').toLowerCase();
                    const categoryLower = String(p.category || '').toLowerCase();
                    const subcategoryLower = String(p.subcategory || '').toLowerCase();
                    const colorLower = String(p.color || '').toLowerCase();
                    const barcodeLower = String(p.barcode || '').toLowerCase();
                    
                    return keywords.some(kw => 
                      nameLower.includes(kw) || 
                      categoryLower.includes(kw) || 
                      subcategoryLower.includes(kw) || 
                      colorLower.includes(kw) || 
                      barcodeLower.includes(kw)
                    );
                  });
                }
              }
            }
 
            // Fallback: Add data.action product if not already matched
            if (data.action && data.action.productId && data.action.productId !== 'new') {
              const actionProd = products.find(p => p && p.id === data.action.productId && p.status === 'active');
              if (actionProd && !matchedProds.some(p => p && p.id === actionProd.id)) {
                matchedProds.push(actionProd);
              }
            } else if (data.action && data.action.productName) {
              const actionProd = products.find(p => p && p.status === 'active' && p.name && String(p.name).toLowerCase().includes(String(data.action.productName).toLowerCase()));
              if (actionProd && !matchedProds.some(p => p && p.id === actionProd.id)) {
                matchedProds.push(actionProd);
              }
            }

            return matchedProds.length > 0 ? matchedProds : undefined;
          })(),
          time: new Date(),
          modelUsed: data.modelUsed
        }
      ]);

      // Speak response to the user
      speakText(botReply);
    } catch (err: any) {
      console.error(err);
      const errText = "Tranzaksiya tahlilida yuklanish xatosi. Qayta ulanishni tekshiring.";
      setMessages(prev => [
        ...prev,
        { id: String(Date.now() + 3), role: 'assistant', text: errText, type: 'error', time: new Date() }
      ]);
      speakText(errText);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {/* Floating launcher pulse pill (Draggable across the viewport) */}
      <motion.div 
        drag
        dragMomentum={false}
        dragTransition={{ bounceStiffness: 600, bounceDamping: 20 }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="fixed bottom-6 right-6 md:bottom-10 md:right-10 z-50 cursor-grab active:cursor-grabbing touch-none select-none"
      >
        <button 
          onClick={() => { setIsOpen(!isOpen); safeCancelSpeech(); }}
          className="w-[72px] h-[72px] md:w-[84px] md:h-[84px] bg-black text-emerald-400 rounded-full flex items-center justify-center shadow-2xl relative border-2 border-slate-900 group cursor-pointer"
        >
          <div className="absolute inset-x-0 inset-y-0 rounded-full bg-emerald-400/20 animate-ping pointer-events-none" />
          <Bot size={34} className="group-hover:rotate-12 transition-transform duration-300 md:size-[38px]" />
          <span className="absolute -top-1 -right-1 bg-gradient-to-r from-red-500 to-rose-600 text-white font-mono text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center animate-bounce border-2 border-slate-950">AI</span>
        </button>
      </motion.div>

      {/* Modern sliding AI assistance panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0, y: 40, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 40, scale: 0.95 }}
            className="fixed bottom-28 right-8 md:bottom-32 md:right-10 w-[410px] max-w-[calc(100vw-2.5rem)] h-[600px] bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-[2.5rem] shadow-4xl z-[100] flex flex-col overflow-hidden text-slate-800 dark:text-slate-100 transition-colors"
          >
            {/* Header */}
            <div className="bg-black text-white p-6 justify-between flex items-center shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-emerald-500/10 text-emerald-400 rounded-2xl">
                  {isListening || isLoading ? <SoundWave /> : <Sparkles size={18} className="animate-pulse" />}
                </div>
                <div>
                  <h3 className="text-sm font-black tracking-tight flex items-center gap-1.5">
                    Ombor AI Yordamchisi 
                    <span className="bg-emerald-500/25 text-emerald-400 text-[8px] tracking-widest font-extrabold uppercase px-1.5 py-0.5 rounded-full">NVIDIA AI</span>
                  </h3>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">NVIDIA Nemotron-3 Ultra (Free API)</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setIsSpeaking(!isSpeaking)} 
                  className={`p-2 rounded-xl transition-all cursor-pointer ${isSpeaking ? 'bg-slate-800 text-emerald-300 font-bold' : 'text-slate-500 hover:text-white'}`}
                  title={isSpeaking ? "Ovozli javoblar ON" : "Ovozli javoblar OFF"}
                >
                  {isSpeaking ? <Volume2 size={16} /> : <VolumeX size={16} />}
                </button>
                <button 
                  onClick={() => { setIsOpen(false); safeCancelSpeech(); }} 
                  className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Tab Switched Header */}
            <div className="flex border-b border-gray-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-[10px] font-black tracking-wider uppercase shrink-0">
              <button 
                type="button"
                onClick={() => setActiveTab('chat')} 
                className={`flex-1 py-3 border-b-2 transition-all cursor-pointer ${activeTab === 'chat' ? 'border-black dark:border-white text-black dark:text-white bg-white dark:bg-slate-900 font-black' : 'border-transparent text-gray-400 dark:text-slate-500 hover:text-gray-650'}`}
              >
                AI CHAT
              </button>
              <button 
                type="button"
                onClick={() => setActiveTab('guide')} 
                className={`flex-1 py-3 border-b-2 transition-all cursor-pointer flex items-center justify-center gap-1.5 ${activeTab === 'guide' ? 'border-black dark:border-white text-black dark:text-white bg-white dark:bg-slate-900 font-black' : 'border-transparent text-gray-405 dark:text-slate-500 hover:text-gray-650'}`}
              >
                <HelpCircle size={11} className="text-amber-500 animate-bounce" />
                HOW-TO BUYRUQLAR (GUIDE)
              </button>
            </div>

            {activeTab === 'chat' ? (
              <>
                {/* Chat Messages */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/40 dark:bg-slate-950/40">
                  {messages.map((m) => {
                    const isAI = m.role === 'assistant';
                    return (
                      <div key={m.id} className={`flex flex-col ${isAI ? 'items-start' : 'items-end'}`}>
                        <div className={`max-w-[85%] rounded-[1.75rem] px-5 py-3.5 text-xs font-semibold leading-relaxed ${
                          isAI 
                            ? (m.type === 'error' ? 'bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/30 text-rose-700 dark:text-rose-300' : 'bg-white dark:bg-slate-800 border border-gray-150 dark:border-slate-700 text-slate-800 dark:text-slate-150 shadow-sm') 
                            : 'bg-black dark:bg-indigo-600 text-white rounded-tr-none'
                        }`}>
                          {m.text}
 
                          {/* Event actions feedback embedded directly inside AI message bubbles */}
                          {m.actionStatus && (
                            <div className="mt-3 pt-3 border-t border-slate-100/60 dark:border-slate-700 flex items-start gap-2 text-[10px] font-black uppercase text-emerald-600 dark:text-emerald-400 tracking-wider font-mono">
                              <Check size={12} className="text-emerald-500 mt-0.5" />
                              <span>{m.actionStatus}</span>
                            </div>
                          )}

                          {/* Filtered products list shown directly under the AI message */}
                          {isAI && m.matchedProducts && m.matchedProducts.length > 0 && (
                            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700 space-y-2 text-slate-850 dark:text-slate-200">
                              <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                <Search size={10} className="stroke-[3]" />
                                <span>Qidiruv natijalari ({m.matchedProducts.length})</span>
                              </div>
                              
                              <div className="max-h-[220px] overflow-y-auto pr-1 space-y-2 no-scrollbar">
                                {m.matchedProducts.map((p: any) => (
                                  <div 
                                    key={p.id} 
                                    className="p-3 bg-slate-50/70 dark:bg-slate-900/50 hover:bg-slate-50 dark:hover:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-2xl flex flex-col gap-2 transition-all shadow-sm"
                                  >
                                    <div className="flex items-start justify-between gap-2">
                                      <div className="min-w-0">
                                        <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate" title={p.name}>
                                          {p.name}
                                        </h4>
                                        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                                          <span className={`text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md ${getCategoryColor(p.category)}`}>
                                            {getCategoryLabel(p.category)}
                                          </span>
                                          {p.subcategory && (
                                            <span className="text-[8px] font-bold text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded-md truncate max-w-[80px]">
                                              {p.subcategory}
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                      
                                      <div className="text-right shrink-0">
                                        <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                                          p.quantity <= 0 
                                            ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/30 dark:text-rose-400' 
                                            : p.quantity <= 5 
                                              ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/30 dark:text-amber-400' 
                                              : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400'
                                        }`}>
                                          {p.quantity <= 0 ? 'Tugagan ⚠️' : `${p.quantity} ${p.unit || 'dona'}`}
                                        </span>
                                      </div>
                                    </div>
                                    
                                    <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100/60 dark:border-slate-800/50">
                                      <div className="font-mono text-[10px] font-black text-slate-800 dark:text-slate-300">
                                        {p.price.toLocaleString()} so'm
                                        <span className="text-[9px] font-normal text-slate-400 dark:text-slate-500 ml-1.5">
                                          (~${(p.price / usdRate).toFixed(2)})
                                        </span>
                                      </div>
                                      
                                      {/* Quick interactive triggers */}
                                      <div className="flex gap-1">
                                        <button 
                                          type="button" 
                                          onClick={() => handleProductAction('kirim', p.name)}
                                          className="px-2 py-1 bg-emerald-500/10 hover:bg-emerald-500 hover:text-white text-emerald-600 dark:text-emerald-400 rounded-lg text-[9px] font-black tracking-wide uppercase transition-all cursor-pointer"
                                        >
                                          + Kirim
                                        </button>
                                        <button 
                                          type="button" 
                                          disabled={p.quantity <= 0}
                                          onClick={() => handleProductAction('sotish', p.name)}
                                          className="px-2 py-1 bg-rose-500/10 hover:bg-rose-500 hover:text-white text-rose-600 dark:text-rose-400 disabled:opacity-30 disabled:hover:bg-rose-500/10 disabled:hover:text-rose-600 rounded-lg text-[9px] font-black tracking-wide uppercase transition-all cursor-pointer"
                                        >
                                          - Sotish
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                        <span className="text-[9px] text-gray-300 dark:text-slate-500 font-bold mt-1 px-1">
                          {m.time?.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          {isAI && m.modelUsed && ` • ${m.modelUsed}`}
                        </span>
                      </div>
                    );
                  })}
                  {isLoading && (
                    <div className="flex items-start">
                      <div className="bg-white dark:bg-slate-800 border border-gray-150 dark:border-slate-700 text-slate-400 dark:text-slate-350 rounded-[1.75rem] px-5 py-3.5 text-xs flex items-center gap-2 shadow-sm italic">
                        <Loader2 className="animate-spin text-emerald-500" size={14} />
                        AI tahlil qilmoqda...
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>
 
                {/* Hint / Helper Pill Footer */}
                <div className="bg-slate-100/60 dark:bg-slate-950/60 border-t border-gray-100/80 dark:border-slate-800 p-3 space-y-1.5">
                  <span className="text-[9px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest px-2 block">Tezkor buyruqlar namunalari:</span>
                  <div className="scroll-x-auto whitespace-nowrap overflow-x-auto no-scrollbar flex gap-2 px-1 pb-1">
                    <button type="button" onClick={() => setInput("shim nechta qoldi?")} className="px-3 py-1.5 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 hover:border-black dark:hover:border-white rounded-full text-[10px] font-bold text-gray-500 dark:text-slate-400 cursor-pointer transition-all">Shimlar zaxirasi</button>
                    <button type="button" onClick={() => setInput("marketdan 5ta suv sotildi")} className="px-3 py-1.5 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 hover:border-black dark:hover:border-white rounded-full text-[10px] font-bold text-gray-500 dark:text-slate-400 cursor-pointer transition-all">5ta suv sotish</button>
                    <button type="button" onClick={() => setInput("market bo'limiga yangi mahsulot qo'sh: pepsi, narxi 12000, miqdori 30 ta")} className="px-3 py-1.5 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 hover:border-black dark:hover:border-white rounded-full text-[10px] font-bold text-gray-450 dark:text-slate-400 border-dashed border-gray-300 dark:border-slate-600 cursor-pointer transition-all">+ Yangi maxsulot yaratish</button>
                    <button type="button" onClick={() => setInput("kiyimga 50 ta ko'ynak qo'sh")} className="px-3 py-1.5 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 hover:border-black dark:hover:border-white rounded-full text-[10px] font-bold text-gray-500 dark:text-slate-400 cursor-pointer transition-all">Stock kirim qilish</button>
                  </div>
                </div>
              </>
            ) : (
              /* Gorgeous Visual Guide / How-To Panel */
              <div className="flex-1 overflow-y-auto p-6 space-y-5 bg-slate-50/40 dark:bg-slate-950/40">
                {/* Info Card banner */}
                <div className="p-5 bg-black dark:bg-slate-950 text-white dark:text-slate-200 rounded-3xl space-y-2 relative overflow-hidden shadow-md">
                  <div className="absolute top-[-20px] right-[-20px] w-24 h-24 bg-emerald-500/10 rounded-full blur-xl pointer-events-none" />
                  <div className="flex items-center gap-2">
                    <HelpCircle size={15} className="text-emerald-400 shrink-0 animate-pulse" />
                    <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400">AQLLI OVOZLI YORDAMCHI</span>
                  </div>
                  <p className="text-[10.5px] text-gray-350 dark:text-slate-400 font-bold leading-relaxed">
                    AI yordamchimiz orqali ombor zaxirasini ovozli yoki matnli buyruqlar yordamida kirim-chiqim qila olasiz. U o'zbek va ingliz tilidagi ifodalarni to'liq tushunadi.
                  </p>
                </div>
 
                {/* Mic usage instruction checklist */}
                <div className="p-4 bg-emerald-50/60 dark:bg-emerald-950/10 border border-emerald-100 dark:border-emerald-900/30 rounded-3xl space-y-2">
                  <span className="text-[10px] font-black text-emerald-800 dark:text-emerald-400 uppercase tracking-wider block">🎙️ Ovoz orqali boshqarish:</span>
                  <ol className="text-[10px] font-bold text-slate-700 dark:text-slate-350 space-y-1 ml-1.5 list-decimal list-inside leading-relaxed">
                    <li>Pastdagi faol <strong className="text-emerald-600 dark:text-emerald-400">Mikrofon (Microphone)</strong> belgisini bosing.</li>
                    <li>Brauzer so'roviga <strong className="text-emerald-600 dark:text-emerald-400">Mikrofonga ruxsat berish</strong> deb tasdiqlang.</li>
                    <li>Quyidagi buyruq namunalaridan birini ovozli gapiring.</li>
                    <li>Suhbatga qaytish va tahlil natijasini ko'rish uchun mikrofonni o'chiring yoki submit bosing!</li>
                  </ol>
                </div>
 
                {/* Categories */}
                <span className="text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest px-1 block">NAMUNALARNI TANLANG (INTERAKTIV):</span>
                
                <div className="space-y-4">
                  {/* Category 1: Check inventory */}
                  <div className="p-4 bg-white dark:bg-slate-800 border border-gray-150 dark:border-slate-700 rounded-3xl space-y-2 text-xs hover:border-gray-300 dark:hover:border-slate-600 transition-all shadow-sm">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 bg-blue-50 dark:bg-blue-950/30 text-blue-500 dark:text-blue-400 rounded-xl">
                        <Search size={13} className="stroke-[2.5]" />
                      </div>
                      <span className="text-[10px] font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider">Mavjud zaxiralarni tekshirish</span>
                    </div>
                    <p className="text-[9.5px] text-gray-400 dark:text-slate-400 font-bold">Har bir tovar zaxirasi qoldig'i yoki statusini tezroq tekshirish uchun:</p>
                    <div className="space-y-1.5">
                      <button 
                        type="button"
                        onClick={() => { setInput("shim nechta qoldi?"); setActiveTab('chat'); }}
                        className="w-full p-2.5 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-850 text-left rounded-xl text-[10.5px] font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between border border-transparent hover:border-blue-100 dark:hover:border-slate-750 cursor-pointer transition-all group"
                      >
                        <span className="font-mono">"Shim qancha qoldi?"</span>
                        <ArrowRight size={11} className="text-gray-300 dark:text-slate-600 group-hover:translate-x-1 transition-transform" />
                      </button>
                      <button 
                        type="button"
                        onClick={() => { setInput("check stock for monitor"); setActiveTab('chat'); }}
                        className="w-full p-2.5 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-850 text-left rounded-xl text-[10.5px] font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between border border-transparent hover:border-blue-100 dark:hover:border-slate-750 cursor-pointer transition-all group"
                      >
                        <span className="font-mono text-indigo-600 dark:text-indigo-400">"check stock for monitor"</span>
                        <ArrowRight size={11} className="text-gray-300 dark:text-slate-600 group-hover:translate-x-1 transition-transform" />
                      </button>
                    </div>
                  </div>
 
                  {/* Category 2: Inflow / Add */}
                  <div className="p-4 bg-white dark:bg-slate-800 border border-gray-150 dark:border-slate-700 rounded-3xl space-y-2 text-xs hover:border-gray-300 dark:hover:border-slate-600 transition-all shadow-sm">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-500 dark:text-emerald-400 rounded-xl">
                        <PlusCircle size={13} className="stroke-[2.5]" />
                      </div>
                      <span className="text-[10px] font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider">Zaxiralarga kirim qilish</span>
                    </div>
                    <p className="text-[9.5px] text-gray-400 dark:text-slate-400 font-bold">Mavjud tovarlar zaxirasiga yangi qabul miqdorlarini birdan qo'shish uchun:</p>
                    <div className="space-y-1.5">
                      <button 
                        type="button"
                        onClick={() => { setInput("kiyimga 50 ta ko'ynak qo'sh"); setActiveTab('chat'); }}
                        className="w-full p-2.5 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-850 text-left rounded-xl text-[10.5px] font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between border border-transparent hover:border-emerald-100 dark:hover:border-slate-750 cursor-pointer transition-all group"
                      >
                        <span className="font-mono">"kiyimga 50 ta ko'ynak qo'sh"</span>
                        <ArrowRight size={11} className="text-gray-300 dark:text-slate-600 group-hover:translate-x-1 transition-transform" />
                      </button>
                      <button 
                        type="button"
                        onClick={() => { setInput("add 10 shirts"); setActiveTab('chat'); }}
                        className="w-full p-2.5 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-850 text-left rounded-xl text-[10.5px] font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between border border-transparent hover:border-emerald-100 dark:hover:border-slate-750 cursor-pointer transition-all group"
                      >
                        <span className="font-mono text-indigo-605 dark:text-indigo-4005">"add 10 shirts"</span>
                        <ArrowRight size={11} className="text-gray-300 dark:text-slate-600 group-hover:translate-x-1 transition-transform" />
                      </button>
                    </div>
                  </div>
 
                  {/* Category 3: Outflow / Reduce */}
                  <div className="p-4 bg-white dark:bg-slate-800 border border-gray-150 dark:border-slate-700 rounded-3xl space-y-2 text-xs hover:border-gray-300 dark:hover:border-slate-600 transition-all shadow-sm">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 bg-rose-50 dark:bg-rose-950/30 text-rose-500 dark:text-rose-400 rounded-xl">
                        <ShoppingBag size={13} className="stroke-[2.5]" />
                      </div>
                      <span className="text-[10px] font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider">Tovar chiqarish va sotish (Sales)</span>
                    </div>
                    <p className="text-[9.5px] text-gray-400 dark:text-slate-400 font-bold">Mijozlarga sotilgan tovarlarni tizimdan avtomatik kamaytirib chiqim qilish uchun:</p>
                    <div className="space-y-1.5">
                      <button 
                        type="button"
                        onClick={() => { setInput("marketdan 5ta suv sotildi"); setActiveTab('chat'); }}
                        className="w-full p-2.5 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-850 text-left rounded-xl text-[10.5px] font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between border border-transparent hover:border-rose-100 dark:hover:border-slate-750 cursor-pointer transition-all group"
                      >
                        <span className="font-mono">"marketdan 5ta suv sotildi"</span>
                        <ArrowRight size={11} className="text-gray-300 dark:text-slate-600 group-hover:translate-x-1 transition-transform" />
                      </button>
                    </div>
                  </div>
 
                  {/* Category 4: New registration */}
                  <div className="p-4 bg-white dark:bg-slate-800 border border-gray-150 dark:border-slate-700 rounded-3xl space-y-2 text-xs hover:border-gray-300 dark:hover:border-slate-600 transition-all shadow-sm">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 bg-amber-50 dark:bg-amber-950/30 text-amber-500 dark:text-amber-400 rounded-xl">
                        <Bot size={13} className="stroke-[2.5]" />
                      </div>
                      <span className="text-[10px] font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider">Yangi mahsulotlarni yaratish</span>
                    </div>
                    <p className="text-[9.5px] text-gray-400 dark:text-slate-400 font-bold">Omboringizda hali mavjud bo'lmagan tovar nomini zudlik bilan bazaga solish:</p>
                    <div className="space-y-1.5">
                      <button 
                        type="button"
                        onClick={() => { setInput("market bo'limiga yangi mahsulot qo'sh: pepsi, narxi 12000, miqdori 30 ta"); setActiveTab('chat'); }}
                        className="w-full p-2.5 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-850 text-left rounded-xl text-[10.5px] font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between border border-transparent hover:border-amber-100 dark:hover:border-slate-750 cursor-pointer transition-all group"
                      >
                        <span className="font-mono text-amber-700 dark:text-amber-400">"market bo'limiga yangi mahsulot qo'sh:..."</span>
                        <ArrowRight size={11} className="text-gray-300 dark:text-slate-600 group-hover:translate-x-1 transition-transform" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
 
            {/* Real-time Voice control status bar */}
            <div className="px-5 py-2 flex items-center justify-between text-[10px] font-bold text-slate-500 dark:text-slate-400 bg-slate-50/50 dark:bg-slate-950/50 border-t border-gray-100 dark:border-slate-800 shrink-0 select-none">
              <span className="flex items-center gap-1.5">
                <span className={`inline-block w-2 h-2 rounded-full ${isListening ? 'bg-rose-500 animate-pulse' : 'bg-slate-350 dark:bg-slate-600'}`} />
                {isListening ? "Ovoz yozilmoqda, gapiring..." : "Ovozli boshqaruv tayyor"}
              </span>
              <button 
                type="button" 
                onClick={() => setAutoSend(!autoSend)}
                className="flex items-center gap-1.5 hover:text-black dark:hover:text-white transition-colors cursor-pointer"
                title="Siz gapirishdan to'xtaganingizdan so'ng buyruqni avtomatik yuborishni yoqish yoki o'chirish"
              >
                <span>Avtomatik yuborish:</span>
                <span className={`px-1.5 py-0.5 rounded text-[8px] font-black tracking-wider uppercase transition-colors ${autoSend ? 'bg-emerald-500/10 text-emerald-500' : 'bg-slate-100 dark:bg-slate-800 text-slate-400'}`}>
                  {autoSend ? "ON" : "OFF"}
                </span>
              </button>
            </div>

            {/* Input Form */}
            <form onSubmit={handleSubmit} className="p-4 border-t border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-3 shrink-0">
              <button 
                type="button"
                onClick={toggleListening}
                className={`relative p-3.5 rounded-full transition-all cursor-pointer flex items-center justify-center ${
                  isListening 
                    ? 'bg-rose-500 text-white shadow-[0_0_12px_rgba(244,63,94,0.5)]' 
                    : isLoading
                    ? 'bg-indigo-600 text-white shadow-[0_0_12px_rgba(79,70,229,0.5)]'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-black dark:hover:text-white hover:scale-105 active:scale-95'
                }`}
                title={isListening ? "Ovozni yozishni to'xtatish" : isLoading ? "AI tahlil qilmoqda..." : "Gapirish va so'rovingizni ovozli yozish"}
              >
                {/* Subtle outer pulsing rings for recording */}
                {isListening && (
                  <>
                    <motion.span 
                      className="absolute inset-0 rounded-full bg-rose-500"
                      initial={{ scale: 1, opacity: 0.6 }}
                      animate={{ scale: 2.0, opacity: 0 }}
                      transition={{ repeat: Infinity, duration: 1.4, ease: "easeOut" }}
                    />
                    <motion.span 
                      className="absolute inset-0 rounded-full bg-rose-500"
                      initial={{ scale: 1, opacity: 0.4 }}
                      animate={{ scale: 2.5, opacity: 0 }}
                      transition={{ repeat: Infinity, duration: 1.4, ease: "easeOut", delay: 0.4 }}
                    />
                  </>
                )}

                {/* Subtle outer pulsing rings for processing */}
                {isLoading && (
                  <>
                    <motion.span 
                      className="absolute inset-0 rounded-full bg-indigo-600"
                      initial={{ scale: 1, opacity: 0.6 }}
                      animate={{ scale: 1.8, opacity: 0 }}
                      transition={{ repeat: Infinity, duration: 1.2, ease: "easeOut" }}
                    />
                    <motion.span 
                      className="absolute inset-0 rounded-full bg-indigo-600"
                      initial={{ scale: 1, opacity: 0.4 }}
                      animate={{ scale: 2.2, opacity: 0 }}
                      transition={{ repeat: Infinity, duration: 1.2, ease: "easeOut", delay: 0.3 }}
                    />
                  </>
                )}

                {/* The core animated icon wrapper */}
                <motion.div 
                  className="relative z-10 flex items-center justify-center"
                  animate={isListening ? { scale: [1, 1.2, 1] } : isLoading ? { rotate: [0, 15, -15, 0] } : {}}
                  transition={isListening ? { repeat: Infinity, duration: 1.4, ease: "easeInOut" } : isLoading ? { repeat: Infinity, duration: 1.0, ease: "easeInOut" } : {}}
                >
                  {isListening ? <MicOff size={16} /> : <Mic size={16} />}
                </motion.div>
              </button>
              <input 
                ref={inputRef}
                type="text" 
                value={input}
                onChange={e => setInput(e.target.value)}
                placeholder={isListening ? "Ovoz eshitilmoqda, gapiring..." : "Buyruq bering (masalan: 3ta suv sotildii)..."}
                className="flex-1 bg-slate-50 dark:bg-slate-800 border-none outline-none focus:ring-2 focus:ring-black dark:focus:ring-slate-100 px-5 py-3 text-xs font-semibold rounded-2xl text-slate-900 dark:text-slate-100 placeholder-slate-400"
              />
              <button 
                type="submit" 
                disabled={!input.trim()}
                className="p-3.5 bg-black dark:bg-indigo-600 text-emerald-400 dark:text-emerald-300 rounded-full hover:scale-105 active:scale-95 disabled:opacity-40 disabled:hover:scale-100 transition-all cursor-pointer"
              >
                <Send size={16} />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
