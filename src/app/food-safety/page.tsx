'use client';

import React from 'react';
import Link from 'next/link';
import { ShieldCheck, AlertTriangle, ArrowLeft, HeartPulse, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

export default function FoodSafetyPage() {
  const { language } = useLanguage();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 text-stone-900">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-500 hover:text-[#1E3A2F] transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{language === 'ru' ? 'На главную' : 'Bosh sahifaga'}</span>
      </Link>

      {/* Legal Review Disclaimer */}
      <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="text-xs space-y-1">
          <p className="font-black uppercase tracking-wider">
            {language === 'ru'
              ? 'Юридическое уведомление: Стандарты безопасности требуют проверки юристом и санитарным экспертом'
              : 'Yuridik ogohlantirish: Xavfsizlik qoidalari yurist va sanitariya mutaxassisi tekshiruvini talab qiladi'}
          </p>
          <p className="text-stone-700">
            {language === 'ru'
              ? 'Стандарты пищевой безопасности разработаны на основе санитарных правил и норм Республики Узбекистан (СанПиН) [ПРОВЕРИТЬ ЮРИСТОМ].'
              : 'Ushbu oziq-ovqat xavfsizligi standartlari O‘zbekiston Respublikasi SanQvaN (SanPiN) talablari [ПРОВЕРИТЬ ЮРИСТОМ] asosida tuzilgan.'}
          </p>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center gap-2 text-xs font-black text-[#1E3A2F] uppercase tracking-wider bg-[#E8F0EB] px-3 py-1 rounded-full w-fit">
          <HeartPulse className="w-3.5 h-3.5" />
          <span>Sanitariya-Gigiyena Talablari va Sifat Nazorati</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-stone-900 tracking-tight">
          {language === 'ru'
            ? 'Пищевая безопасность и стандарты качества'
            : 'Oziq-ovqat Xavfsizligi va Sifat Standartlari'}
        </h1>
        <p className="text-xs text-stone-500 font-mono">
          BarakaUP Oziq-ovqat Xavfsizligi Kodeksi • Andijon Piloti
        </p>
      </div>

      <div className="prose prose-stone max-w-none text-xs sm:text-sm space-y-6 leading-relaxed text-stone-700">
        <div className="p-5 rounded-3xl bg-[#E8F0EB] border border-[#1E3A2F]/20 space-y-2">
          <h3 className="font-black text-stone-900 text-sm flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#1E3A2F]" />
            <span>Asosiy Qoida: Yaroqlilik Muddati va Sifat</span>
          </h3>
          <p className="text-stone-700">
            BarakaUP platformasida <strong>muddati o‘tgan yoki buzilgan taomlarni sotish qat’iyan man etiladi!</strong>
            Bizning maqsadimiz — kun davomida sotilmagan, lekin to‘liq yangi, iste’molga 100% yaroqli taomlarni
            isrof bo‘lishidan saqlab qolishdir.
          </p>
        </div>

        <section className="space-y-3">
          <h2 className="text-base font-black text-stone-900">1. Hamkor oshxona va do‘konlar majburiyatlari</h2>
          <div className="space-y-2">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#1E3A2F] shrink-0 mt-0.5" />
              <span><strong>SanPiN talablariga rioya etish:</strong> Barcha mahsulotlar O‘zbekiston sanitariya qoidalariga muvofiq tayyorlangan va saqlangan bo‘lishi shart.</span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#1E3A2F] shrink-0 mt-0.5" />
              <span><strong>Harorat rejimiga amal qilish:</strong> Issiq taomlar issiq holda, sovuq taomlar esa sovutilgan peshtaxtalarda saqlanishi ta’minlanadi.</span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#1E3A2F] shrink-0 mt-0.5" />
              <span><strong>Toza qadoqlash:</strong> Har bir buyurtma germetik yoki maxsus oziq-ovqat qutilariga qadoqlanadi.</span>
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-black text-stone-900">2. Xaridor tomonidan tekshirish huquqi</h2>
          <p>
            Xaridor muassasaga kelib taomni qabul qilib olayotganda, qadoq butunligini va taom sifatini
            ko‘zdan kechirishga haqli. Agar taom talabga javob bermasa:
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Kassada taomni olishdan bosh tortish va boshqasiga almashtirishni so‘rash;</li>
            <li>Platformada darhol «Nizo» tugmasini bosib, to‘langan pulni to‘liq qaytarib olish mumkin.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
