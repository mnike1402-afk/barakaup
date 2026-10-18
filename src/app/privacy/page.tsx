'use client';

import React from 'react';
import Link from 'next/link';
import { ShieldCheck, AlertTriangle, ArrowLeft, Lock } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

export default function PrivacyPolicyPage() {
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

      {/* Legal Review Disclaimer Alert */}
      <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="text-xs space-y-1">
          <p className="font-black uppercase tracking-wider">
            {language === 'ru'
              ? 'Юридическое уведомление: Текст требует проверки юристом'
              : 'Yuridik ogohlantirish: Matn yurist tekshiruvini talab qiladi'}
          </p>
          <p className="text-stone-700">
            {language === 'ru'
              ? 'Настоящий проект политики конфиденциальности подготовлен для MVP-пилота платформы BarakaUP в Андижане и подлежит обязательной адаптации сертифицированным юристом согласно законодательству Республики Узбекистан.'
              : 'Ushbu maxfiylik siyosati loyihasi BarakaUP platformasining Andijon shahridagi MVP-piloti uchun tayyorlangan bo‘lib, O‘zbekiston Respublikasi qonunchiligiga muvofiq yurist tomonidan tasdiqlanishi shart.'}
          </p>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center gap-2 text-xs font-black text-[#1E3A2F] uppercase tracking-wider bg-[#E8F0EB] px-3 py-1 rounded-full w-fit">
          <Lock className="w-3.5 h-3.5" />
          <span>O‘zbekiston Respublikasi «Shaxsiy ma’lumotlar to‘g‘risida»gi Qonuni (№ O‘RQ-547)</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-stone-900 tracking-tight">
          {language === 'ru' ? 'Политика конфиденциальности' : 'Maxfiylik Siyosati'}
        </h1>
        <p className="text-xs text-stone-500 font-mono">
          Amaldagi tahrir: 19-oktabr 2026-yil • Versiya: 1.0 (Pilot)
        </p>
      </div>

      <div className="prose prose-stone max-w-none text-xs sm:text-sm space-y-6 leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-base font-black text-stone-900">1. Umumiy qoidalar</h2>
          <p className="text-stone-700">
            Ushbu Maxfiylik siyosati «BarakaUP» (bundan buyon matnda «Operator» yoki «Platforma») tomonidan
            foydalanuvchilar (xaridorlar va hamkor oshxonalar)ning shaxsiy ma’lumotlarini yig‘ish, saqlash,
            ishlov berish va himoya qilish tartibini belgilaydi.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-black text-stone-900">2. Ma’lumotlarni O‘zbekiston hududida saqlash talabi</h2>
          <p className="text-stone-700">
            O‘zbekiston Respublikasining 2019-yil 2-iyuldagi «Shaxsiy ma’lumotlar to‘g‘risida»gi Qonuni 27-1-moddasiga
            muvofiq, O‘zbekiston Respublikasi fuqarolarining shaxsiy ma’lumotlariga axborot texnologiyalaridan
            foydalangan holda ishlov berishda ularning jismonan O‘zbekiston Respublikasi hududida joylashgan
            serverlarda saqlanishi ta’minlanadi.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-black text-stone-900">3. Yig‘iladigan ma’lumotlar tarkibi</h2>
          <ul className="list-disc pl-5 space-y-1 text-stone-700">
            <li>Ism, familiya va telefon raqami (autentifikatsiya va buyurtmani topshirish uchun).</li>
            <li>Elektron pochta manzili (ixtiyoriy, hisob-kitoblar va kvitansiyalar uchun).</li>
            <li>Geolokatsiya ma’lumotlari (foydalanuvchiga yaqin atrofdagi ortiqcha taomlarni ko‘rsatish uchun).</li>
            <li>Buyurtmalar tarixi va qutqarilgan oziq-ovqat statistikasi.</li>
            <li>Texnik ma’lumotlar: IP-manzil, brauzer turi, kirish vaqti va xavfsizlik jurnallari.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-black text-stone-900">4. To‘lov ma’lumotlari xavfsizligi</h2>
          <p className="text-stone-700">
            Platforma foydalanuvchilarning bank karta raqamlari yoki CVV/CVC kodlarini saqlamaydi.
            Onlayn to‘lovlar to‘g‘ridan-to‘g‘ri litsenziyalangan to‘lov tashkilotlari (Click, Payme, Uzum)
            shifrlangan shlyuzlari orqali amalga oshiriladi.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-black text-stone-900">5. Foydalanuvchining huquqlari</h2>
          <p className="text-stone-700">
            Foydalanuvchi o‘zining shaxsiy ma’lumotlarini o‘zgartirish, to‘ldirish yoki hisobini butunlay
            o‘chirishni talab qilish huquqiga ega. Buning uchun platforma qo‘llab-quvvatlash xizmati
            (support@barakaup.uz) bilan bog‘lanish kifoya.
          </p>
        </section>
      </div>
    </div>
  );
}
