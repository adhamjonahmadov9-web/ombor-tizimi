import React, { useState, useRef } from 'react';
import { motion } from 'motion/react';
import { X, Printer, Download, Receipt, Copy, Check } from 'lucide-react';

interface ReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  tx: any;
  usdRate: number;
}

export function ReceiptModal({ isOpen, onClose, tx, usdRate }: ReceiptModalProps) {
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  if (!isOpen || !tx) return null;

  // Formatting variables
  const dateStr = tx.createdAt?.toDate 
    ? tx.createdAt.toDate().toLocaleString('uz-UZ') 
    : new Date(tx.createdAt || Date.now()).toLocaleString('uz-UZ');
  
  const originalSubtotal = tx.quantity * tx.price;
  const finalTotal = tx.totalAmount !== undefined 
    ? tx.totalAmount 
    : (originalSubtotal - (tx.discount || 0));
  
  const usdAmount = (finalTotal / usdRate).toFixed(2);
  const txShortId = tx.id ? tx.id.toUpperCase().slice(0, 8) : 'NEW_TX';

  // 1. HIDDEN IFRAME PRINTING HELPER
  const handlePrint = () => {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'absolute';
    iframe.style.width = '0px';
    iframe.style.height = '0px';
    iframe.style.border = 'none';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document || iframe.contentDocument;
    if (doc) {
      doc.open();
      doc.write(`
        <html>
          <head>
            <title>RECEIPT_${txShortId}</title>
            <style>
              @page {
                size: auto;
                margin: 0mm;
              }
              body {
                font-family: 'Courier New', Courier, monospace;
                width: 80mm;
                margin: 0 auto;
                padding: 15px;
                color: #000;
                font-size: 11px;
                line-height: 1.4;
              }
              .center {
                text-align: center;
              }
              .title {
                font-size: 15px;
                font-weight: bold;
                text-transform: uppercase;
                margin: 0 0 4px 0;
              }
              .subtitle {
                font-size: 9px;
                margin: 0 0 10px 0;
                color: #333;
              }
              .divider {
                border-top: 1px dashed #000;
                margin: 10px 0;
              }
              .details {
                margin-bottom: 10px;
                font-size: 10px;
              }
              .flex-row {
                display: flex;
                justify-content: space-between;
              }
              .bold {
                font-weight: bold;
              }
              .totals {
                font-size: 11px;
                margin-top: 5px;
              }
              .footer {
                text-align: center;
                margin-top: 20px;
                font-size: 9px;
              }
            </style>
          </head>
          <body>
            <div class="center">
              <h1 class="title">OMBOR NAZORATI</h1>
              <p class="subtitle">Sotuv Cheki №: ${txShortId}</p>
            </div>
            <div class="divider"></div>
            <div class="details">
              <div class="flex-row"><span>Sana:</span><span>${dateStr}</span></div>
              <div class="flex-row"><span>Operator:</span><span>${tx.operatorEmail || 'Adhamjon'}</span></div>
              <div class="flex-row"><span>Turi:</span><span>${tx.type === 'chiqim' ? 'Sotuv (Chiqim)' : 'Kirim'}</span></div>
            </div>
            <div class="divider"></div>
            <div class="items">
              <div class="bold" style="margin-bottom: 2px;">${tx.productName}</div>
              <div class="flex-row">
                <span>${tx.quantity} dona x ${tx.price.toLocaleString()} so'm</span>
                <span>${originalSubtotal.toLocaleString()} so'm</span>
              </div>
            </div>
            <div class="divider"></div>
            <div class="totals font-mono">
              ${tx.discount > 0 ? `
              <div class="flex-row">
                <span>Chegirma:</span>
                <span>-${tx.discount.toLocaleString()} so'm</span>
              </div>
              ` : ''}
              <div class="flex-row bold" style="font-size: 12px; margin-top: 2px;">
                <span>YAKUNIY SO'M:</span>
                <span>${finalTotal.toLocaleString()} so'm</span>
              </div>
              <div class="flex-row bold" style="font-size: 10px; margin-top: 2px; color: #111;">
                <span>YAKUNIY USD:</span>
                <span>$${Number(usdAmount).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
              </div>
            </div>
            <div class="divider"></div>
            <div class="footer">
              <p>Xaridingiz uchun rahmat!</p>
              <p>Tizim: Ombor Nazorati Pro</p>
            </div>
          </body>
        </html>
      `);
      doc.close();

      setTimeout(() => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        setTimeout(() => {
          document.body.removeChild(iframe);
        }, 1000);
      }, 400);
    }
  };

  // 2. CANVAS IMAGE GENERATION HELPER
  const handleDownloadImage = () => {
    setDownloading(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 450;
      canvas.height = 560;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Base background & styled borders
      ctx.fillStyle = '#FCFBFA';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.strokeStyle = '#D1D5DB';
      ctx.lineWidth = 6;
      ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

      // Top headers
      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 20px "Courier New", Courier, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('OMBOR NAZORATI', canvas.width / 2, 50);

      ctx.fillStyle = '#64748B';
      ctx.font = 'bold 11px "Courier New", Courier, monospace';
      ctx.fillText(`CHEK №: ${txShortId}`, canvas.width / 2, 72);

      // Separator
      const drawDashLine = (y: number) => {
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(35, y);
        ctx.lineTo(canvas.width - 35, y);
        ctx.stroke();
        ctx.setLineDash([]);
      };

      drawDashLine(90);

      // Metadata info
      ctx.font = '12px "Courier New", Courier, monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#334155';
      
      ctx.fillText(`Sana:      ${dateStr}`, 40, 125);
      ctx.fillText(`Operator:  ${tx.operatorEmail || 'Adhamjon'}`, 40, 147);
      ctx.fillText(`Amaliyot:  ${tx.type === 'chiqim' ? "Sotuv (Chiqim)" : "Qabul (Kirim)"}`, 40, 169);

      drawDashLine(190);

      // Item title
      ctx.font = 'bold 14px "Courier New", Courier, monospace';
      ctx.fillStyle = '#0F172A';
      ctx.fillText(tx.productName, 40, 222);

      // Description & amounts align
      ctx.font = '12px "Courier New", Courier, monospace';
      ctx.fillStyle = '#475569';
      ctx.fillText(`${tx.quantity} dona x ${tx.price.toLocaleString()} so'm`, 40, 246);
      
      ctx.textAlign = 'right';
      ctx.font = 'bold 13px "Courier New", Courier, monospace';
      ctx.fillText(`${originalSubtotal.toLocaleString()} so'm`, canvas.width - 40, 246);

      drawDashLine(280);

      // Total Summaries
      ctx.textAlign = 'left';
      ctx.font = '12px "Courier New", Courier, monospace';
      ctx.fillStyle = '#64748B';
      
      let currY = 310;
      if (tx.discount > 0) {
        ctx.fillText('Chegirma:', 40, currY);
        ctx.textAlign = 'right';
        ctx.fillText(`-${tx.discount.toLocaleString()} so'm`, canvas.width - 40, currY);
        ctx.textAlign = 'left';
        currY += 24;
      }

      ctx.font = 'bold 15px "Courier New", Courier, monospace';
      ctx.fillStyle = '#0F172A';
      ctx.fillText("YAKUNIY SO'M:", 40, currY);
      ctx.textAlign = 'right';
      ctx.fillText(`${finalTotal.toLocaleString()} UZS`, canvas.width - 40, currY);

      currY += 24;
      ctx.textAlign = 'left';
      ctx.font = 'bold 13px "Courier New", Courier, monospace';
      ctx.fillStyle = '#059669'; // High emerald accent
      ctx.fillText('USD EKIVALENTI:', 40, currY);
      ctx.textAlign = 'right';
      ctx.fillText(`$${Number(usdAmount).toLocaleString('en-US', { minimumFractionDigits: 2 })}`, canvas.width - 40, currY);

      drawDashLine(currY + 24);

      // Bottom footer notes
      ctx.textAlign = 'center';
      ctx.fillStyle = '#64748B';
      ctx.font = 'italic 11px "Courier New", Courier, monospace';
      ctx.fillText('Xaridingiz uchun rahmat!', canvas.width / 2, currY + 60);
      
      ctx.font = '8px "Courier New", Courier, monospace';
      ctx.fillText('TIZIM: OMBOR NAZORATI PRO', canvas.width / 2, currY + 76);

      // Trigger standard visual download
      const imageURL = canvas.toDataURL('image/png');
      const downloader = document.createElement('a');
      downloader.href = imageURL;
      downloader.download = `chek-${txShortId}.png`;
      document.body.appendChild(downloader);
      downloader.click();
      document.body.removeChild(downloader);
    } catch (err) {
      console.error("Canvas export failed: ", err);
    } finally {
      setDownloading(false);
    }
  };

  // 3. TEXT-BASED EXPORT HELPER
  const handleCopyText = () => {
    const textReceipt = `
========================================
             OMBOR NAZORATI             
          Xarid Cheki No: ${txShortId}      
========================================
Sana:      ${dateStr}
Operator:  ${tx.operatorEmail || 'Adhamjon'}
Harakat:   ${tx.type === 'chiqim' ? 'Sotuv (Chiqim)' : 'Qabul (Kirim)'}
----------------------------------------
Mahsulot:  ${tx.productName}
Hajmi:     ${tx.quantity} dona x ${tx.price.toLocaleString()} so'm
Summa:     ${originalSubtotal.toLocaleString()} so'm
----------------------------------------
${tx.discount > 0 ? `Chegirma:  -${tx.discount.toLocaleString()} so'm\n` : ''}YAKUNIY SO'M: ${finalTotal.toLocaleString()} UZS
YAKUNIY USD:  $${Number(usdAmount).toLocaleString('en-US', { minimumFractionDigits: 2 })}
========================================
       Xaridingiz uchun rahmat!         
========================================
    `;
    navigator.clipboard.writeText(textReceipt.trim());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div id="receipt-modal-backdrop" className="fixed inset-0 z-[120] flex items-center justify-center p-6 bg-black/60 backdrop-blur-md overflow-y-auto">
      <motion.div 
        initial={{ y: 20, opacity: 0, scale: 0.95 }} 
        animate={{ y: 0, opacity: 1, scale: 1 }} 
        exit={{ y: 20, opacity: 0, scale: 0.95 }}
        className="bg-zinc-950 text-white w-full max-w-md rounded-[2.5rem] p-8 shadow-3xl flex flex-col gap-6 border border-zinc-800"
      >
        {/* Header toolbar */}
        <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
          <div className="flex items-center gap-2">
            <Receipt className="text-emerald-400" size={18} />
            <span className="text-xs font-black uppercase tracking-wider font-mono text-zinc-400">Tranzaksiya Cheki</span>
          </div>
          <button 
            type="button" 
            onClick={onClose} 
            className="p-2 hover:bg-zinc-800 rounded-full transition-colors cursor-pointer text-zinc-400 hover:text-white"
            title="Yopish"
          >
            <X size={18} />
          </button>
        </div>

        {/* Paper visual content container */}
        <div className="relative bg-[#FAFAF9] text-zinc-900 rounded-[1.5rem] p-6 shadow-inner overflow-hidden font-mono text-xs select-none">
          {/* Top zigzag simulation line */}
          <div className="absolute top-0 inset-x-0 h-1 bg-[repeating-linear-gradient(45deg,#EFEFEF,0,4px,#FAFAF9,4px,8px)]"></div>

          {/* Core Invoice Content */}
          <div className="space-y-4">
            <div className="text-center">
              <h3 className="text-sm font-black tracking-widest text-zinc-950 uppercase">OMBOR NAZORATI</h3>
              <p className="text-[10px] text-zinc-500 font-bold mt-1">Sotuv Cheki: #{txShortId}</p>
            </div>

            <div className="border-t border-dashed border-zinc-300 my-2"></div>

            <div className="space-y-1.5 text-[11px] text-zinc-600 font-bold">
              <div className="flex justify-between"><span>Sana:</span><span className="text-zinc-900 font-black">{dateStr}</span></div>
              <div className="flex justify-between"><span>Operator:</span><span className="text-zinc-900 font-black">{tx.operatorEmail || 'Adhamjon'}</span></div>
              <div className="flex justify-between"><span>Harakat:</span><span className="text-neutral-900 font-extrabold uppercase">{tx.type === 'chiqim' ? 'Sotuv' : 'Kirim'}</span></div>
            </div>

            <div className="border-t border-dashed border-zinc-300 my-2"></div>

            <div className="space-y-1">
              <div className="font-extrabold text-zinc-950 text-sm">{tx.productName}</div>
              <div className="flex justify-between text-zinc-600 font-bold">
                <span>{tx.quantity} dona x {tx.price.toLocaleString()} so'm</span>
                <span className="text-zinc-950 font-black">{originalSubtotal.toLocaleString()} so'm</span>
              </div>
            </div>

            <div className="border-t border-dashed border-zinc-300 my-2"></div>

            <div className="space-y-1 text-right">
              {tx.discount > 0 && (
                <div className="flex justify-between text-zinc-500 font-bold text-[11px]">
                  <span>Chegirma:</span>
                  <span className="text-rose-600 font-black">-{tx.discount.toLocaleString()} so'm</span>
                </div>
              )}
              <div className="flex justify-between text-zinc-950 font-black text-sm pt-1">
                <span>YAKUNIY SO'M:</span>
                <span>{finalTotal.toLocaleString()} UZS</span>
              </div>
              <div className="flex justify-between text-emerald-700 font-black tracking-tight text-xs font-mono">
                <span>USD EKIVALENTI:</span>
                <span>${Number(usdAmount).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
              </div>
            </div>

            <div className="border-t border-dashed border-zinc-300 my-2"></div>

            <div className="text-center text-[10px] text-zinc-400 font-bold mt-2">
              <p className="italic">Xaridingiz uchun rahmat!</p>
              <p className="mt-1 font-mono tracking-wider text-[9px]">TIZIM: OMBOR NAZORATI PRO</p>
            </div>
          </div>

          {/* Bottom zigzag simulation line */}
          <div className="absolute bottom-0 inset-x-0 h-1 bg-[repeating-linear-gradient(45deg,#EFEFEF,0,4px,#FAFAF9,4px,8px)]"></div>
        </div>

        {/* Dynamic Interactive Toolbar Controls */}
        <div className="grid grid-cols-3 gap-2 pt-2">
          {/* Printing action */}
          <button
            type="button"
            onClick={handlePrint}
            className="flex flex-col items-center justify-center p-4 bg-zinc-900 border border-zinc-800 rounded-3xl hover:bg-zinc-850 hover:text-emerald-400 transition-all cursor-pointer font-bold text-[10px]"
          >
            <Printer size={16} className="mb-1.5" />
            <span>Chop Etish</span>
          </button>

          {/* Canvas PNG download */}
          <button
            type="button"
            disabled={downloading}
            onClick={handleDownloadImage}
            className="flex flex-col items-center justify-center p-4 bg-zinc-900 border border-zinc-800 rounded-3xl hover:bg-zinc-850 hover:text-emerald-400 transition-all cursor-pointer font-bold text-[10px] disabled:opacity-50"
          >
            <Download size={16} className="mb-1.5 animate-bounce" />
            <span>{downloading ? 'Yozilmoqda...' : 'Rasm (PNG)'}</span>
          </button>

          {/* Copy plain ascii text receipt */}
          <button
            type="button"
            onClick={handleCopyText}
            className="flex flex-col items-center justify-center p-4 bg-zinc-900 border border-zinc-800 rounded-3xl hover:bg-zinc-850 hover:text-emerald-400 transition-all cursor-pointer font-bold text-[10px]"
          >
            {copied ? (
              <Check size={16} className="mb-1.5 text-emerald-400" />
            ) : (
              <Copy size={16} className="mb-1.5" />
            )}
            <span>{copied ? 'Nusxalandi!' : "Matn nusxa"}</span>
          </button>
        </div>

        {/* Hint banner */}
        <div className="p-3 bg-indigo-950/40 border border-indigo-900/30 text-indigo-400 text-[10px] text-center font-bold rounded-2xl">
          Tizim orqali chekni tahrirlashsiz chop etishingiz yoki "Save as PDF" qilib yuklashingiz mumkin.
        </div>
      </motion.div>
    </div>
  );
}
