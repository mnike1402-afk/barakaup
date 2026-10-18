'use client';

import React from 'react';
import Link from 'next/link';
import { CheckSquare, AlertTriangle, ArrowLeft } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

export default function ConsentPage() {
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
              ? 'Юридическое уведомление: Текст согласия требует проверки юристом'
              : 'Yuridik ogohlantirish: Rozilik hujjati matni yurist tekshiruvini talab qiladi'}
          </p>
          <p className="text-stone-700">
            {language === 'ru'
              ? 'Текст согласия на обработку персональных данных составлен в соответствии с требованиями законодательства Республики Узбекистан [ПРОВЕРИТЬ ЮРИСТОМ].'
              : 'Shaxsiy ma’lumotlarni qayta ishlashga rozilik bildirish matni qonunchilik talablari [ПРОВЕРИТЬ ЮРИСТОМ] asosida tuzilgan.'}
          </p>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center gap-2 text-xs font-black text-[#1E3A2F] uppercase tracking-wider bg-[#E8F0EB] px-3 py-1 rounded-full w-fit">
          <CheckSquare className="w-3.5 h-3.5" />
          <span>Shaxsiy Ma’lumotlarni Qayta Ishlashga Rozilik</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-stone-900 tracking-tight">
          {language === 'ru'
            ? 'Согласие на обработку персональных данных'
            : 'Shaxsiy Ma’lumotlarni Qayta Ishlashga Rozilik'}
        </h1>
      </div>

      <div className="prose prose-stone max-w-none text-xs sm:text-sm space-y-6 leading-relaxed text-stone-700">
        <p>
          Men, BarakaUP platformasida ro‘yxatdan o‘tish yoki buyurtma berish orqali, «BarakaUP» operatoriga o‘zimning
          shaxsiy ma’lumotlarimga quyidagi shartlar asosida avtomatlashtirilgan vositalar yordamida ishlov berishga
          o‘z ixtiyorim bilan to‘liq va cheklovlarsiz rozilik beraman.
        </p>

        <section className="space-y-2">
          <h2 className="text-base font-black text-stone-900">1. Rozilik beriladigan ma’lumotlar ro‘yxati</h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>Familiya, ism, sharif;</li>
            <li>Mobil telefon raqami;</li>
            <li>Elektron pochta manzili;</li>
            <li>Buyurtma berilgan vaqt va joylashuv geolokatsiyasi;</li>
            <li>Buyurtma tarkibi, to‘lov usuli va qutqarilgan oziq-ovqat miqdori.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-black text-stone-900">2. Ishlov berish maqsadlari</h2>
          <p>
            Shaxsiy ma’lumotlar faqatgina buyurtmalarni rasmiylashtirish, xaridor va do‘kon o‘rtasida mahsulotni
            topshirishni muvofiqlashtirish, shuningdek hisob-kitoblarni amalga oshirish va sifat nazorati maqsadida
            qayta ishlanadi.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-black text-stone-900">3. Saqlash joyi</h2>
          <p>
            Barcha shaxsiy ma’lumotlar jismonan O‘zbekiston Respublikasi hududida joylashgan serverlarda
            qonunchilik talablariga qat’iy rioya qilingan holda saqlanadi.
          </p>
        </section>
      </div>
    </div>
  );
}
