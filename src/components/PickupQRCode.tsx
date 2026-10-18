'use client';

import React, { useState, useEffect } from 'react';
import { QrCode, Maximize2, Copy, Check, Share2, X, Hash } from 'lucide-react';
import QRCode from 'qrcode';
import { sound } from '@/lib/sound';
import { useLanguage } from '@/context/LanguageContext';

interface PickupQRCodeProps {
  code: string;
  orderNumber: string;
  businessName: string;
  pinCode?: string | null;
  qrToken?: string | null;
}

export default function PickupQRCode({ code, orderNumber, businessName, pinCode, qrToken }: PickupQRCodeProps) {
  const [copied, setCopied] = useState(false);
  const [copiedPin, setCopiedPin] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const { t, language } = useLanguage();

  const qrPayload = qrToken || `BUP-QR:${orderNumber}:${code}:${pinCode || ''}`;

  useEffect(() => {
    QRCode.toDataURL(qrPayload, {
      width: 320,
      margin: 2,
      color: {
        dark: '#060C08',
        light: '#FFFFFF',
      },
      errorCorrectionLevel: 'M',
    })
      .then((url) => setQrDataUrl(url))
      .catch((err) => console.error('Failed generating real QR code:', err));
  }, [qrPayload]);

  const copyCode = () => {
    navigator.clipboard.writeText(code);
    sound.playPing();
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const copyPin = () => {
    if (pinCode) {
      navigator.clipboard.writeText(pinCode);
      sound.playPing();
      setCopiedPin(true);
      setTimeout(() => setCopiedPin(false), 2000);
    }
  };

  const shareToTelegram = () => {
    sound.playPop();
    const pinText = pinCode ? ` (PIN: ${pinCode})` : '';
    const text =
      language === 'ru'
        ? `Мой заказ в BarakaUP: #${orderNumber} (${businessName}). Код: ${code}${pinText}`
        : language === 'uz'
        ? `Mening BarakaUP buyurtmam: #${orderNumber} (${businessName}). Kod: ${code}${pinText}`
        : `My BarakaUP pickup order: #${orderNumber} (${businessName}). Code: ${code}${pinText}`;
    const url = `https://t.me/share/url?url=${encodeURIComponent(window.location.href)}&text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  return (
    <div className="space-y-4">
      {/* Visual QR Container */}
      <div className="relative p-5 rounded-3xl bg-black/60 border border-emerald-500/40 shadow-[0_0_30px_rgba(34,197,94,0.18)] flex flex-col items-center text-center space-y-4 group">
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

        {/* Real Decodable QR Image */}
        <div
          onClick={() => setModalOpen(true)}
          className="cursor-pointer bg-white p-3 rounded-2xl shadow-lg border-2 border-emerald-500/40 hover:scale-105 transition-transform flex items-center justify-center min-w-[150px] min-h-[150px]"
        >
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt={`QR Code for Order ${orderNumber}`}
              className="w-36 h-36 sm:w-40 sm:h-40 object-contain rounded-lg"
            />
          ) : (
            <div className="w-36 h-36 sm:w-40 sm:h-40 bg-stone-100 animate-pulse rounded-lg flex items-center justify-center text-stone-400 text-xs font-mono">
              Generating...
            </div>
          )}
        </div>

        {/* Credentials Row: Pickup Code + PIN */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-sm">
          {/* Pickup Code */}
          <div className="bg-[#0B150E] border border-emerald-500/30 rounded-2xl p-2.5 flex flex-col items-center justify-center shadow-inner">
            <span className="text-[10px] uppercase font-bold text-stone-400 tracking-wider">
              {t.pickupCodeTitle || 'Pickup Code'}
            </span>
            <div className="flex items-center gap-1.5 mt-1">
              <span className="font-mono text-xl font-black tracking-widest text-emerald-400">
                {code}
              </span>
              <button
                onClick={copyCode}
                className="p-1.5 rounded-lg bg-black/40 hover:bg-emerald-950 border border-emerald-500/20 text-stone-300 hover:text-emerald-400 transition-colors"
                title={t.orderCopyCode || 'Copy'}
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {/* 4-Digit Numeric PIN Fallback */}
          {pinCode ? (
            <div className="bg-[#0B150E] border border-amber-500/40 rounded-2xl p-2.5 flex flex-col items-center justify-center shadow-inner">
              <span className="text-[10px] uppercase font-bold text-amber-400 tracking-wider flex items-center gap-1">
                <Hash className="w-3 h-3" />
                <span>Verbal PIN</span>
              </span>
              <div className="flex items-center gap-1.5 mt-1">
                <span className="font-mono text-xl font-black tracking-widest text-amber-300">
                  {pinCode}
                </span>
                <button
                  onClick={copyPin}
                  className="p-1.5 rounded-lg bg-black/40 hover:bg-amber-950 border border-amber-500/20 text-stone-300 hover:text-amber-400 transition-colors"
                  title="Copy PIN"
                >
                  {copiedPin ? <Check className="w-3.5 h-3.5 text-amber-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-[#0B150E] border border-stone-800 rounded-2xl p-2.5 flex flex-col items-center justify-center text-stone-500 text-xs">
              <span>Standard Order</span>
            </div>
          )}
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

            <div className="bg-white p-4 rounded-3xl inline-block shadow-2xl mx-auto border-4 border-emerald-400">
              {qrDataUrl && (
                <img
                  src={qrDataUrl}
                  alt={`QR Code for Order ${orderNumber}`}
                  className="w-56 h-56 object-contain rounded-xl"
                />
              )}
            </div>

            <div className="space-y-2">
              <div className="font-mono text-3xl font-black tracking-widest text-emerald-400 bg-black/60 py-2 px-4 rounded-2xl border border-emerald-500/40 inline-block shadow-lg">
                {code}
              </div>
              {pinCode && (
                <div className="flex items-center justify-center gap-2">
                  <span className="text-xs text-stone-400 font-bold">Og‘zaki PIN:</span>
                  <span className="font-mono text-xl font-black text-amber-300 bg-black/60 px-3 py-1 rounded-xl border border-amber-500/40">
                    {pinCode}
                  </span>
                </div>
              )}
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
