'use client';

import React, { useState } from 'react';
import { QrCode, Maximize2, Copy, Check, Share2, Sparkles, X } from 'lucide-react';
import { sound } from '@/lib/sound';
import { useLanguage } from '@/context/LanguageContext';

interface PickupQRCodeProps {
  code: string;
  orderNumber: string;
  businessName: string;
}

// Generate a deterministic 21x21 visual QR matrix seeded by the code string
function generateQRMatrix(code: string): boolean[][] {
  const size = 21;
  const matrix: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  // Finder pattern helper (7x7)
  const addFinder = (top: number, left: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        matrix[top + r][left + c] = isBorder || isCenter;
      }
    }
  };

  // Top-left, top-right, bottom-left finders
  addFinder(0, 0);
  addFinder(0, 14);
  addFinder(14, 0);

  // Timing patterns
  for (let i = 8; i < 13; i++) {
    matrix[6][i] = i % 2 === 0;
    matrix[i][6] = i % 2 === 0;
  }

  // Deterministic data fill based on code character hashes
  let hash = 0;
  for (let i = 0; i < code.length; i++) {
    hash = (hash << 5) - hash + code.charCodeAt(i);
    hash |= 0;
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      // Skip finders & separators
      const inFinder1 = r < 8 && c < 8;
      const inFinder2 = r < 8 && c > 12;
      const inFinder3 = r > 12 && c < 8;
      const inTiming = r === 6 || c === 6;

      if (!inFinder1 && !inFinder2 && !inFinder3 && !inTiming) {
        // pseudo-random pseudo-qr pattern
        const val = ((r * 31 + c * 17) ^ hash) % 3 === 0;
        matrix[r][c] = val;
      }
    }
  }

  return matrix;
}

export default function PickupQRCode({ code, orderNumber, businessName }: PickupQRCodeProps) {
  const [copied, setCopied] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const { t, language } = useLanguage();

  const matrix = generateQRMatrix(code);

  const copyCode = () => {
    navigator.clipboard.writeText(code);
    sound.playPing();
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const shareToTelegram = () => {
    sound.playPop();
    const text =
      language === 'ru'
        ? `Мой заказ в BarakaUP: #${orderNumber} (${businessName}). Код выдачи: ${code}`
        : language === 'uz'
        ? `Mening BarakaUP buyurtmam: #${orderNumber} (${businessName}). Olib ketish kodi: ${code}`
        : `My BarakaUP pickup order: #${orderNumber} (${businessName}). Code: ${code}`;
    const url = `https://t.me/share/url?url=${encodeURIComponent(window.location.href)}&text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  return (
    <div className="space-y-4">
      {/* Visual QR Container */}
      <div className="relative p-5 rounded-3xl bg-black/60 border border-emerald-500/40 shadow-[0_0_30px_rgba(34,197,94,0.18)] flex flex-col items-center text-center space-y-3 group">
        <div className="flex items-center justify-between w-full text-xs text-stone-400 pb-1">
          <span className="flex items-center gap-1.5 font-bold text-emerald-400">
            <QrCode className="w-4 h-4" />
            <span>QR PICKUP PASS</span>
          </span>
          <button
            onClick={() => setModalOpen(true)}
            className="p-1 text-stone-400 hover:text-emerald-400 transition-colors"
            title="Kattalashtirish"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>

        {/* SVG Matrix */}
        <div
          onClick={() => setModalOpen(true)}
          className="cursor-pointer bg-white p-3 rounded-2xl shadow-lg border-2 border-emerald-500/40 hover:scale-105 transition-transform"
        >
          <svg
            viewBox="0 0 21 21"
            className="w-36 h-36 sm:w-40 sm:h-40"
            shapeRendering="crispEdges"
          >
            {matrix.map((row, r) =>
              row.map((active, c) => (
                <rect
                  key={`${r}-${c}`}
                  x={c}
                  y={r}
                  width="1"
                  height="1"
                  fill={active ? '#060C08' : '#ffffff'}
                />
              ))
            )}
          </svg>
        </div>

        {/* 6-Character Big Code */}
        <div className="space-y-1">
          <div className="text-[10px] uppercase font-bold text-stone-400 tracking-wider">
            {t.pickupCodeTitle}
          </div>
          <div className="flex items-center justify-center gap-2">
            <span className="font-mono text-2xl font-black tracking-widest text-emerald-400 bg-black/50 px-4 py-1.5 rounded-xl border border-emerald-500/30">
              {code}
            </span>
            <button
              onClick={copyCode}
              className="p-2 rounded-xl bg-[#0E1811] hover:bg-[#14241a] border border-emerald-500/30 text-stone-300 hover:text-emerald-400 transition-colors"
              title={t.orderCopyCode}
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="flex items-center gap-2 pt-1 w-full justify-center">
          <button
            onClick={shareToTelegram}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0E1811] hover:bg-[#16271c] border border-emerald-500/25 text-[11px] font-bold text-stone-200 transition-all shadow-xs"
          >
            <Share2 className="w-3.5 h-3.5 text-blue-400" />
            <span>Telegram</span>
          </button>
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-950/60 hover:bg-emerald-900/60 border border-emerald-500/30 text-[11px] font-bold text-emerald-400 transition-all shadow-xs"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>Kassada ko&apos;rsatish</span>
          </button>
        </div>
      </div>

      {/* Full-Screen QR Modal for Cashier Scanning */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-xl animate-in fade-in duration-200">
          <div className="relative w-full max-w-sm bg-[#09150E] border-2 border-emerald-500/50 rounded-3xl p-6 text-center space-y-5 shadow-[0_0_60px_rgba(34,197,94,0.3)]">
            <button
              onClick={() => setModalOpen(false)}
              className="absolute top-4 right-4 p-2 text-stone-400 hover:text-white rounded-full bg-black/50"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400 bg-emerald-950/80 px-3 py-1 rounded-full border border-emerald-500/30">
                {businessName}
              </span>
              <h3 className="text-xl font-black text-white mt-2">
                Olib Ketish Chiptasi
              </h3>
              <p className="text-xs text-stone-400">
                Kassirga skanerlash yoki kodni aytish uchun ko&apos;rsating
              </p>
            </div>

            <div className="bg-white p-5 rounded-3xl inline-block shadow-2xl mx-auto border-4 border-emerald-400">
              <svg
                viewBox="0 0 21 21"
                className="w-56 h-56"
                shapeRendering="crispEdges"
              >
                {matrix.map((row, r) =>
                  row.map((active, c) => (
                    <rect
                      key={`${r}-${c}`}
                      x={c}
                      y={r}
                      width="1"
                      height="1"
                      fill={active ? '#060C08' : '#ffffff'}
                    />
                  ))
                )}
              </svg>
            </div>

            <div className="space-y-1">
              <div className="font-mono text-3xl font-black tracking-widest text-emerald-400 bg-black/60 py-2 px-4 rounded-2xl border border-emerald-500/40 inline-block shadow-lg">
                {code}
              </div>
              <p className="text-[11px] text-stone-400">
                Buyurtma: #{orderNumber}
              </p>
            </div>

            <button
              onClick={() => setModalOpen(false)}
              className="btn-neon w-full py-3 rounded-2xl text-xs font-black shadow-lg"
            >
              Yopish
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
