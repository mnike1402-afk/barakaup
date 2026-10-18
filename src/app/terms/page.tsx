'use client';

import React from 'react';
import Link from 'next/link';
import { FileText, AlertTriangle, ArrowLeft } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

export default function TermsOfServicePage() {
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
              ? 'Юридическое уведомление: Текст оферты требует проверки юристом'
              : 'Yuridik ogohlantirish: Oferta matni yurist tekshiruvini talab qiladi'}
          </p>
          <p className="text-stone-700">
            {language === 'ru'
              ? 'Настоящий документ является проектом публичной оферты маркетплейса BarakaUP для пилотного запуска в г. Андижан и подлежит обязательной правовой экспертизе юристом до промышленной эксплуатации.'
              : 'Ushbu hujjat BarakaUP platformasining Andijon shahridagi sinov loyihasi uchun ommaviy oferta qoralamasi bo‘lib, rasmiy tasdiqlash uchun yurist tekshiruvi shart.'}
          </p>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center gap-2 text-xs font-black text-[#1E3A2F] uppercase tracking-wider bg-[#E8F0EB] px-3 py-1 rounded-full w-fit">
          <FileText className="w-3.5 h-3.5" />
          <span>Ommaviy Oferta va Foydalanish Shartlari</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-stone-900 tracking-tight">
          {language === 'ru' ? 'Пользовательское соглашение и Оферта' : 'Foydalanish Qoidalari va Ommaviy Oferta'}
        </h1>
        <p className="text-xs text-stone-500 font-mono">
          Kuchga kirish sanasi: 19-oktabr 2026-yil
        </p>
      </div>

      <div className="prose prose-stone max-w-none text-xs sm:text-sm space-y-6 leading-relaxed text-stone-700">
        <section className="space-y-2">
          <h2 className="text-base font-black text-stone-900">1. Atamalar va tushunchalar</h2>
          <p>
            <strong>«BarakaUP» (Platforma)</strong> — sotilmagan, lekin iste’molga to‘liq yaroqli va xavfsiz oziq-ovqat
            mahsulotlarini 30% dan 50% gacha chegirma bilan realizatsiya qilish uchun mo‘ljallangan axborot-vositachilik platformasi.
          </p>
          <p>
            <strong>«Surprise Box»</strong> — umumiy ovqatlanish korxonasining kunlik ortib qolgan turli xil yangi taomlari
            jamlanmasi bo‘lib, tarkibi mahsulot qoldig‘iga qarab shakllantiriladi.
          </p>
          <p>
            <strong>«Olib ketish oynasi (Pickup Window)»</strong> — xaridor buyurtma qilingan taomni muassasadan o‘zi olib
            ketishi shart bo‘lgan aniq belgilangan vaqt oralig‘i.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-black text-stone-900">2. 10-daqiqalik bronlash va chekaut qoidalari</h2>
          <p>
            Xaridor chekaut sahifasida buyurtmani shakllantirganda, qoldiq zaxirasi 10 daqiqa muddatga xaridor uchun
            band qilinadi. Ushbu vaqt ichida to‘lov amalga oshirilmasa yoki tasdiqlanmasa, buyurtma avtomatik tarzda
            «EXPIRED» holatiga o‘tadi va qoldiq umumiy sotuvga qaytariladi.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-black text-stone-900">3. Naqd to‘lov (CASH) siyosati va No-Show cheklovlari</h2>
          <p>
            Oziq-ovqat mahsulotlarining nobud bo‘lishining oldini olish maqsadida platformada quyidagi qoidalar amal qiladi:
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Yangi foydalanuvchilar bir vaqtning o‘zida ko‘pi bilan 2 ta faol naqd buyurtma bera oladilar (maksimal 150 000 so‘m).</li>
            <li>Belgilangan vaqtda olib ketilmagan taom uchun «NO_SHOW» belgilanadi.</li>
            <li>Ketma-ket 2 marotaba buyurtmani olib ketmagan foydalanuvchi uchun naqd to‘lov funksiyasi bloklanadi va faqat onlayn to‘lov (Click/Payme) qoldiriladi.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-black text-stone-900">4. Nizolarni hal qilish va to‘lovni qaytarish</h2>
          <p>
            Agar taom sifati sanitariya talablariga javob bermasa yoki do‘kon buyurtmani taqdim eta olmasa, xaridor
            kabinet orqali «Nizo (Dispute)» ochish huquqiga ega. Admin tekshiruvidan so‘ng mablag‘ xaridor hisobiga
            to‘liq qaytariladi.
          </p>
        </section>
      </div>
    </div>
  );
}
