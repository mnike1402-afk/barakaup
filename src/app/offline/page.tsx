'use client';

import React from 'react';
import { WifiOff, RefreshCw, QrCode, ShieldCheck, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useLanguage } from '@/context/LanguageContext';

export default function OfflinePage() {
  const { language } = useLanguage();

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-stone-200 text-center space-y-6 shadow-sm">
        <div className="w-16 h-16 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto ring-8 ring-amber-50/50">
          <WifiOff className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-black text-stone-900 tracking-tight">
            {language === 'ru'
              ? 'Нет подключения к интернету'
              : 'Internet aloqasi mavjud emas'}
          </h1>
          <p className="text-sm text-stone-600 leading-relaxed">
            {language === 'ru'
              ? 'Проверьте соединение с сетью. Сохраненные QR-коды и PIN-коды ваших активных заказов остаются доступными для выдачи в заведении.'
              : 'Tarmoq ulanishini tekshiring. Faol buyurtmalaringizning saqlangan QR va PIN kodlari do‘konda ko‘rsatish uchun oflayn rejimda mavjud.'}
          </p>
        </div>

        <div className="p-4 bg-stone-50 rounded-2xl border border-stone-100 flex items-center gap-3 text-left">
          <QrCode className="w-6 h-6 text-[#C9452A] shrink-0" />
          <div className="text-xs">
            <div className="font-bold text-stone-800">
              {language === 'ru' ? 'Оффлайн-доступ к QR' : 'Oflayn QR kodlar'}
            </div>
            <div className="text-stone-500">
              {language === 'ru'
                ? 'Кэш авторизации сохраняет ваши коды'
                : 'Keshdagi buyurtmalar kodi saqlangan'}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={() => window.location.reload()}
            className="flex-1 py-3 px-4 rounded-xl bg-[#C9452A] hover:bg-[#a8341e] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition"
          >
            <RefreshCw className="w-4 h-4" />
            <span>{language === 'ru' ? 'Повторить попытку' : 'Qayta urinish'}</span>
          </button>
          <Link
            href="/"
            className="py-3 px-4 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-sm flex items-center justify-center gap-2 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{language === 'ru' ? 'На главную' : 'Bosh sahifa'}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
