'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import {
  Store,
  DollarSign,
  ShoppingBag,
  TrendingUp,
  PackageCheck,
  Plus,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
  Camera,
  RefreshCw,
  Star,
  Scale,
  X,
  QrCode,
  Hash,
} from 'lucide-react';
import jsQR from 'jsqr';
import { sound } from '@/lib/sound';

interface SellerAnalytics {
  businessName: string;
  totalRevenue: number;
  totalMealsRescued: number;
  rescuedKg?: number;
  rating?: number;
  reviewsCount?: number;
  activeListingsCount: number;
  pendingOrdersCount: number;
}

export default function SellerDashboardPage() {
  const { user } = useAuth();
  const { t, language } = useLanguage();

  const [analytics, setAnalytics] = useState<SellerAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  // Quick verify code desk state
  const [code, setCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<{
    success: boolean;
    message: string;
    order?: any;
  } | null>(null);

  // Repeat yesterday state
  const [repeating, setRepeating] = useState(false);
  const [repeatMessage, setRepeatMessage] = useState<string | null>(null);

  // Camera QR Scanner Modal State
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationFrameId = useRef<number | null>(null);

  const loadStats = async () => {
    try {
      const res = await fetch('/api/seller/analytics');
      if (res.ok) {
        const data = await res.json();
        setAnalytics(data);
      }
    } catch {
      // Fallback default
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role === 'SELLER') {
      loadStats();
    } else {
      setLoading(false);
    }
  }, [user]);

  // Handle 1-Tap Repeat Yesterday
  const handleRepeatYesterday = async () => {
    setRepeating(true);
    setRepeatMessage(null);
    try {
      const res = await fetch('/api/seller/listings/repeat-yesterday', {
        method: 'POST',
      });
      const data = await res.json();
      if (res.ok) {
        sound.playSuccess();
        setRepeatMessage(
          language === 'ru'
            ? `Вчерашнее предложение «${data.listing.title}» успешно опубликовано на сегодня!`
            : `Kechagi «${data.listing.title}» taklifi bugun uchun muvaffaqiyatli qayta joylandi!`
        );
        loadStats();
      } else {
        sound.playPop();
        setRepeatMessage(data.error || 'Qayta joylashda xatolik yuz berdi');
      }
    } catch (err: any) {
      sound.playPop();
      setRepeatMessage(err.message || 'Server xatosi');
    } finally {
      setRepeating(false);
    }
  };

  // Verification helper
  const performVerify = async (credential: { code?: string; pinCode?: string; qrToken?: string }) => {
    setVerifying(true);
    setVerifyResult(null);

    try {
      const res = await fetch('/api/seller/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credential),
      });

      const data = await res.json();

      if (res.ok) {
        sound.playSuccess();
        setVerifyResult({
          success: true,
          message:
            language === 'ru'
              ? `Заказ #${data.order.orderNumber || data.order.id.slice(0, 8)} успешно подтверждён и выдан!`
              : `Buyurtma #${data.order.orderNumber || data.order.id.slice(0, 8)} muvaffaqiyatli topshirildi va yakunlandi!`,
          order: data.order,
        });
        setCode('');
        loadStats();
      } else {
        sound.playPop();
        setVerifyResult({
          success: false,
          message: data.error || (language === 'ru' ? 'Неверный код получения' : "Noto'g'ri olib ketish kodi"),
        });
      }
    } catch {
      sound.playPop();
      setVerifyResult({
        success: false,
        message: language === 'ru' ? 'Ошибка связи с сервером' : "Server bilan bog'lanishda xatolik",
      });
    } finally {
      setVerifying(false);
    }
  };

  const handleManualVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code) return;
    performVerify({ code: code.trim().toUpperCase() });
  };

  // Camera QR Scanner Loop
  const startCamera = async () => {
    setCameraOpen(true);
    setCameraError(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 640 }, height: { ideal: 480 } },
      });
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        await videoRef.current.play();
        scanQRCode();
      }
    } catch (err: any) {
      setCameraError(
        language === 'ru'
          ? 'Камера недоступна или нет разрешения. Используйте ручной ввод PIN/кода.'
          : 'Kameraga ruxsat berilmadi yoki mavjud emas. Og‘zaki PIN yoki kodni kiriting.'
      );
    }
  };

  const stopCamera = () => {
    if (animationFrameId.current) {
      cancelAnimationFrame(animationFrameId.current);
      animationFrameId.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  const scanQRCode = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    if (video.readyState === video.HAVE_ENOUGH_DATA && context) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);

      const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
      const decodedQR = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: 'dontInvert',
      });

      if (decodedQR && decodedQR.data) {
        stopCamera();
        performVerify({ code: decodedQR.data });
        return;
      }
    }

    animationFrameId.current = requestAnimationFrame(scanQRCode);
  };

  const formatUZS = (val: number) => {
    return new Intl.NumberFormat('uz-UZ').format(val) + " so'm";
  };

  if (!user || user.role !== 'SELLER') {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <div className="foodloop-card card-warm rounded-3xl border border-[#E8E3D9] bg-white p-8 space-y-4 text-stone-900">
          <Store className="w-12 h-12 text-[#1E3A2F] mx-auto" />
          <h2 className="text-xl font-black text-stone-900">
            {language === 'ru' ? 'Требуется доступ продавца' : 'Sotuvchi Huquqi Talab Qilinadi'}
          </h2>
          <p className="text-xs text-stone-600">
            {language === 'ru'
              ? 'Этот портал предназначен для зарегистрированных заведений и пекарен.'
              : 'Ushbu portal faqat ro\'yxatdan o\'tgan hamkor oshxona va do\'konlar uchun mo\'ljallangan.'}
          </p>
          <a
            href="/login?redirect=/seller"
            className="btn-accent inline-block text-xs font-black px-6 py-2.5 rounded-2xl shadow-md"
          >
            {language === 'ru' ? 'Войти как продавец' : 'Sotuvchi sifatida kirish'}
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-black text-[#1E3A2F] uppercase tracking-wider bg-[#E8F0EB] px-2.5 py-0.5 rounded-md">
              {t.navSellerDashboard}
            </span>
            <span className="text-xs text-stone-500">• Andijon, O&apos;zbekiston</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-stone-900 mt-1">
            {analytics?.businessName || user.businessName || 'Sotuvchi Paneli'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* 1-Tap Repeat Yesterday Button */}
          <button
            onClick={handleRepeatYesterday}
            disabled={repeating}
            className="inline-flex items-center gap-1.5 bg-[#E8F0EB] hover:bg-[#d5e5db] text-[#1E3A2F] border border-[#1E3A2F]/20 text-xs font-black px-4 py-2.5 rounded-2xl transition-all shadow-xs disabled:opacity-50"
            title="Kechagi faol taklifni bugun uchun nusxalash"
          >
            <RefreshCw className={`w-4 h-4 ${repeating ? 'animate-spin' : ''}`} />
            <span>
              {repeating
                ? language === 'ru' ? 'Копирование...' : 'Joylanmoqda...'
                : language === 'ru' ? 'Повторить вчерашнее (1 тап)' : 'Kechagini takrorlash (1-tap)'}
            </span>
          </button>

          <a
            href="/seller/listings"
            className="btn-accent inline-flex items-center gap-1.5 text-xs font-black px-4 py-2.5 rounded-2xl shadow-md"
          >
            <Plus className="w-4 h-4" />
            <span>{t.sellerAddSurpriseDrop}</span>
          </a>
          <a
            href="/seller/orders"
            className="inline-flex items-center gap-1.5 bg-white hover:bg-stone-50 text-stone-800 border border-[#E8E3D9] text-xs font-bold px-4 py-2.5 rounded-2xl transition-all shadow-xs"
          >
            <PackageCheck className="w-4 h-4 text-[#1E3A2F]" />
            <span>{t.navOrders}</span>
          </a>
        </div>
      </div>

      {repeatMessage && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{repeatMessage}</span>
          </div>
          <button onClick={() => setRepeatMessage(null)} className="text-emerald-700 hover:text-emerald-950">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* KPI Cards: Revenue, Meals Saved, Rescued KG, Rating, Pending, Active */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Revenue */}
        <div className="foodloop-card card-warm rounded-3xl p-5 border border-[#E8E3D9] shadow-xs space-y-2 bg-white text-stone-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-500">{t.sellerKpiRevenue}</span>
            <div className="p-2 rounded-xl bg-[#E8F0EB] text-[#1E3A2F]">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-[#1E3A2F]">
            {formatUZS(analytics?.totalRevenue || 0)}
          </div>
          <p className="text-[10px] text-stone-500">{t.sellerKpiRevenueSub}</p>
        </div>

        {/* Rescued Food (KG & Portions) */}
        <div className="foodloop-card card-warm rounded-3xl p-5 border border-[#E8E3D9] shadow-xs space-y-2 bg-white text-stone-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-500">
              {language === 'ru' ? 'Спасённая еда' : 'Qutqarilgan taom'}
            </span>
            <div className="p-2 rounded-xl bg-[#E8F0EB] text-[#1E3A2F]">
              <Scale className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-[#1E3A2F]">
            {analytics?.rescuedKg || 0} kg
          </div>
          <p className="text-[10px] text-stone-500">
            {analytics?.totalMealsRescued || 0} ta porsiya qutqarildi
          </p>
        </div>

        {/* Rating & Reviews */}
        <div className="foodloop-card card-warm rounded-3xl p-5 border border-[#E8E3D9] shadow-xs space-y-2 bg-white text-stone-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-500">
              {language === 'ru' ? 'Рейтинг заведения' : 'Muassasa reytingi'}
            </span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <Star className="w-4 h-4 fill-amber-500" />
            </div>
          </div>
          <div className="text-2xl font-black text-amber-600 flex items-center gap-1.5">
            <span>{analytics?.rating ? analytics.rating.toFixed(1) : '5.0'}</span>
            <span className="text-xs text-stone-400 font-normal">/ 5.0</span>
          </div>
          <p className="text-[10px] text-stone-500">
            {analytics?.reviewsCount || 0} ta xaridor sharhlari asosida
          </p>
        </div>

        {/* Active Drops */}
        <div className="foodloop-card card-warm rounded-3xl p-5 border border-[#E8E3D9] shadow-xs space-y-2 bg-white text-stone-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-500">{t.sellerKpiActive}</span>
            <div className="p-2 rounded-xl bg-orange-50 text-[#C9452A]">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-[#C9452A]">
            {analytics?.activeListingsCount || 0} ta
          </div>
          <p className="text-[10px] text-stone-500">
            {analytics?.pendingOrdersCount || 0} {t.sellerKpiPendingSub}
          </p>
        </div>
      </div>

      {/* QUICK PICKUP VERIFICATION BANNER WITH CAMERA QR & 4-DIGIT PIN */}
      <div className="rounded-3xl bg-[#1E3A2F] border border-[#2A4E40] p-6 sm:p-8 text-white shadow-md space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F59E0B] uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4" />
              <span>{t.pickupVerifyTitle}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white">
              {t.sellerVerifyTitle}
            </h2>
            <p className="text-xs text-[#E8F0EB] max-w-lg">
              Xaridor QR-kodini kamera orqali skanerlang yoki 4 xonali PIN / kodni qo‘lda kiriting.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
            {/* Camera Scan Button */}
            <button
              type="button"
              onClick={startCamera}
              className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-300 font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-xs"
            >
              <Camera className="w-4 h-4" />
              <span>{language === 'ru' ? 'Сканировать QR' : 'QR Skaner'}</span>
            </button>

            {/* Manual PIN / Code Form */}
            <form onSubmit={handleManualVerify} className="flex gap-2 w-full sm:w-auto">
              <input
                type="text"
                required
                placeholder="BUP-XXXX yoki PIN"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className="px-4 py-3 bg-white/10 border border-white/25 rounded-2xl font-mono text-sm font-bold text-white placeholder-white/40 tracking-wider text-center focus:outline-hidden focus:border-[#F59E0B]"
              />
              <button
                type="submit"
                disabled={verifying}
                className="btn-accent text-xs font-black px-6 py-3 rounded-2xl shadow-md transition-all whitespace-nowrap flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {verifying ? <span>{t.sellerVerifying}</span> : <span>{t.sellerVerifyButton}</span>}
              </button>
            </form>
          </div>
        </div>

        {verifyResult && (
          <div
            className={`p-4 rounded-2xl border text-xs flex items-center gap-2 ${
              verifyResult.success
                ? 'bg-[#E8F0EB] border-[#1E3A2F]/30 text-[#1E3A2F]'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            {verifyResult.success ? (
              <CheckCircle2 className="w-5 h-5 text-[#1E3A2F] shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
            )}
            <span className="font-bold">{verifyResult.message}</span>
          </div>
        )}
      </div>

      {/* CAMERA SCANNER MODAL */}
      {cameraOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-xl animate-in fade-in duration-200">
          <div className="relative w-full max-w-md bg-[#09150E] border-2 border-emerald-500/50 rounded-3xl p-6 text-center space-y-4 shadow-[0_0_60px_rgba(34,197,94,0.3)]">
            <button
              onClick={stopCamera}
              className="absolute top-4 right-4 p-2 text-stone-400 hover:text-white rounded-full bg-black/50"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-1">
              <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400 bg-emerald-950/80 px-3 py-1 rounded-full border border-emerald-500/30">
                Kamera Skaneri
              </span>
              <h3 className="text-xl font-black text-white mt-2">
                Xaridor QR Kodini Yo‘naltiring
              </h3>
              <p className="text-xs text-stone-400">
                Kamera kvadratini xaridor ekranidagi QR-kodga qarating
              </p>
            </div>

            {cameraError ? (
              <div className="p-4 rounded-2xl bg-red-950/50 border border-red-500/40 text-red-300 text-xs space-y-2">
                <AlertCircle className="w-6 h-6 mx-auto text-red-400" />
                <p>{cameraError}</p>
              </div>
            ) : (
              <div className="relative rounded-2xl overflow-hidden border-2 border-emerald-500/40 bg-black aspect-square flex items-center justify-center">
                <video ref={videoRef} className="w-full h-full object-cover" />
                <canvas ref={canvasRef} className="hidden" />
                <div className="absolute inset-8 border-2 border-dashed border-emerald-400/80 rounded-2xl pointer-events-none animate-pulse flex items-center justify-center">
                  <QrCode className="w-12 h-12 text-emerald-400/30" />
                </div>
              </div>
            )}

            {/* Fallback 4-Digit PIN input inside modal */}
            <div className="pt-2 border-t border-stone-800 text-left space-y-2">
              <div className="text-[11px] font-bold text-stone-300 flex items-center gap-1">
                <Hash className="w-3.5 h-3.5 text-amber-400" />
                <span>Kamera ishlamasa: 4 xonali PIN kiriting</span>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={4}
                  placeholder="PIN: 4821"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-4 py-2 bg-stone-900 border border-stone-700 rounded-xl font-mono text-sm text-center text-white focus:outline-hidden focus:border-amber-400"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (code.length === 4) {
                      stopCamera();
                      performVerify({ pinCode: code });
                    }
                  }}
                  className="btn-accent px-4 py-2 rounded-xl text-xs font-black"
                >
                  Tasdiqlash
                </button>
              </div>
            </div>

            <button
              onClick={stopCamera}
              className="btn-neon w-full py-2.5 rounded-xl text-xs font-black shadow-lg"
            >
              Yopish
            </button>
          </div>
        </div>
      )}

      {/* Navigation Quick Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Manage Orders */}
        <a
          href="/seller/orders"
          className="foodloop-card card-warm rounded-3xl p-6 border border-[#E8E3D9] shadow-xs hover:shadow-md transition-all group bg-white text-stone-900 flex flex-col justify-between"
        >
          <div className="space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#E8F0EB] text-[#1E3A2F] flex items-center justify-center">
              <PackageCheck className="w-6 h-6" />
            </div>
            <h3 className="font-extrabold text-lg text-stone-900 group-hover:text-[#1E3A2F] transition-colors">
              {t.sellerNavOrdersCardTitle}
            </h3>
            <p className="text-xs text-stone-600 leading-relaxed">
              {t.sellerNavOrdersCardDesc}
            </p>
          </div>
          <div className="pt-4 flex items-center gap-1.5 text-xs font-bold text-[#1E3A2F]">
            <span>{language === 'ru' ? 'Перейти' : 'Ochish'}</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </a>

        {/* Manage Surplus Inventory */}
        <a
          href="/seller/listings"
          className="foodloop-card card-warm rounded-3xl p-6 border border-[#E8E3D9] shadow-xs hover:shadow-md transition-all group bg-white text-stone-900 flex flex-col justify-between"
        >
          <div className="space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-orange-50 text-[#C9452A] flex items-center justify-center">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <h3 className="font-extrabold text-lg text-stone-900 group-hover:text-[#C9452A] transition-colors">
              {t.sellerNavListingsCardTitle}
            </h3>
            <p className="text-xs text-stone-600 leading-relaxed">
              {t.sellerNavListingsCardDesc}
            </p>
          </div>
          <div className="pt-4 flex items-center gap-1.5 text-xs font-bold text-[#C9452A]">
            <span>{language === 'ru' ? 'Перейти' : 'Ochish'}</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </a>

        {/* Store Profile Settings */}
        <a
          href="/seller/profile"
          className="foodloop-card card-warm rounded-3xl p-6 border border-[#E8E3D9] shadow-xs hover:shadow-md transition-all group bg-white text-stone-900 flex flex-col justify-between"
        >
          <div className="space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-[#D97706] flex items-center justify-center">
              <Store className="w-6 h-6" />
            </div>
            <h3 className="font-extrabold text-lg text-stone-900 group-hover:text-[#D97706] transition-colors">
              {t.sellerNavProfileCardTitle}
            </h3>
            <p className="text-xs text-stone-600 leading-relaxed">
              {t.sellerNavProfileCardDesc}
            </p>
          </div>
          <div className="pt-4 flex items-center gap-1.5 text-xs font-bold text-[#D97706]">
            <span>{language === 'ru' ? 'Перейти' : 'Ochish'}</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </a>
      </div>
    </div>
  );
}
