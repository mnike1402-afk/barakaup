'use client';

import React, { useEffect, useState } from 'react';
import { Clock, AlertTriangle, Sparkles } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

interface PickupCountdownProps {
  pickupStart: string | Date;
  pickupEnd: string | Date;
  compact?: boolean;
}

export default function PickupCountdown({
  pickupStart,
  pickupEnd,
  compact = false,
}: PickupCountdownProps) {
  const { language } = useLanguage();
  const [now, setNow] = useState<Date>(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const start = new Date(pickupStart);
  const end = new Date(pickupEnd);

  const isBefore = now < start;
  const isDuring = now >= start && now <= end;
  const isPast = now > end;

  // Time diff calculations
  const diffMs = isBefore ? start.getTime() - now.getTime() : end.getTime() - now.getTime();
  const diffMins = Math.max(0, Math.floor(diffMs / (1000 * 60)));
  const diffHours = Math.floor(diffMins / 60);
  const remMins = diffMins % 60;

  const formatDuration = () => {
    if (diffHours > 0) {
      if (language === 'ru') return `${diffHours} ч ${remMins} мин`;
      if (language === 'uz') return `${diffHours}s ${remMins}d`;
      return `${diffHours}h ${remMins}m`;
    }
    if (language === 'ru') return `${diffMins} мин`;
    if (language === 'uz') return `${diffMins} daqiqa`;
    return `${diffMins} mins`;
  };

  // Progress percentage (0 to 100)
  const totalWindow = end.getTime() - start.getTime();
  const elapsed = Math.max(0, now.getTime() - start.getTime());
  const progressPercent = Math.min(100, Math.round((elapsed / Math.max(1, totalWindow)) * 100));

  if (compact) {
    if (isDuring) {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-black text-emerald-400 bg-emerald-950/80 border border-emerald-500/40 px-2 py-0.5 rounded-full animate-pulse">
          <Sparkles className="w-3 h-3" />
          <span>
            {language === 'ru' ? 'Выдача открыта!' : language === 'uz' ? 'Hozir ochiq!' : 'Collecting now!'} ({formatDuration()})
          </span>
        </span>
      );
    }
    if (isBefore) {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-stone-400 bg-black/40 border border-emerald-500/20 px-2 py-0.5 rounded-full">
          <Clock className="w-3 h-3 text-emerald-400" />
          <span>
            {language === 'ru' ? 'Через' : language === 'uz' ? 'Boshlanishiga' : 'In'} {formatDuration()}
          </span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-stone-500 bg-stone-900 px-2 py-0.5 rounded-full">
        {language === 'ru' ? 'Время вышло' : language === 'uz' ? 'Vaqt tugagan' : 'Ended'}
      </span>
    );
  }

  return (
    <div className="p-3.5 rounded-2xl bg-[#09150D] border border-emerald-500/30 space-y-2 text-xs">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 font-bold">
          <Clock className={`w-4 h-4 ${isDuring ? 'text-emerald-400 animate-pulse' : 'text-stone-400'}`} />
          <span className="text-white">
            {isDuring
              ? (language === 'ru' ? '🔥 Выдача открыта прямо сейчас!' : language === 'uz' ? '🔥 Hozir olib ketish vaqti!' : '🔥 Collection Window is Open!')
              : isBefore
              ? (language === 'ru' ? 'Окно выдачи откроется через:' : language === 'uz' ? 'Olib ketish vaqti boshlanishiga:' : 'Pickup Window Opens In:')
              : (language === 'ru' ? 'Время выдачи завершено' : language === 'uz' ? 'Olib ketish vaqti tugagan' : 'Collection Window Closed')}
          </span>
        </div>

        {!isPast && (
          <span className="font-mono font-black text-emerald-400">
            {formatDuration()}
          </span>
        )}
      </div>

      {isDuring && (
        <div className="space-y-1">
          <div className="w-full bg-black/60 rounded-full h-1.5 overflow-hidden border border-emerald-500/20">
            <div
              className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full transition-all duration-500"
              style={{ width: `${100 - progressPercent}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] text-stone-400">
            <span>{start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            <span>{end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          </div>
        </div>
      )}
    </div>
  );
}
