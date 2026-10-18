'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { Home, MapPin, ShoppingBag, Clock, User, Store, ShieldCheck } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';

export default function BottomNav() {
  const pathname = usePathname();
  const { itemCount } = useCart();
  const { user } = useAuth();
  const { t } = useLanguage();

  const navItems = [
    {
      label: t.navHome,
      href: '/',
      icon: Home,
      isActive: pathname === '/',
    },
    {
      label: t.navMap,
      href: '/map',
      icon: MapPin,
      isActive: pathname === '/map',
    },
    {
      label: t.navCart,
      href: '/checkout',
      icon: ShoppingBag,
      isActive: pathname === '/checkout',
      badge: itemCount > 0 ? itemCount : undefined,
    },
    {
      label: t.navOrders,
      href: '/orders',
      icon: Clock,
      isActive: pathname.startsWith('/orders'),
    },
    {
      label: user?.role === 'SELLER' ? t.navSellerDashboard : user?.role === 'ADMIN' ? 'Admin' : (t.navProfile || 'Profil'),
      href: user?.role === 'SELLER' ? '/seller' : user?.role === 'ADMIN' ? '/admin' : user ? '/orders' : '/login',
      icon: user?.role === 'SELLER' ? Store : user?.role === 'ADMIN' ? ShieldCheck : User,
      isActive: pathname.startsWith('/seller') || pathname.startsWith('/admin') || pathname === '/login',
    },
  ];

  return (
    <div className="md:hidden foodloop-bottom-nav px-3 py-2 flex items-center justify-around">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <a
            key={item.href}
            href={item.href}
            className={`flex flex-col items-center justify-center p-1.5 transition-all relative ${
              item.isActive
                ? 'text-emerald-400 font-bold scale-105'
                : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            <div className="relative">
              <Icon className="w-5 h-5" />
              {item.badge && (
                <span className="absolute -top-1.5 -right-2 bg-emerald-500 text-stone-950 text-[10px] font-black w-4 h-4 rounded-full flex items-center justify-center shadow-xs">
                  {item.badge}
                </span>
              )}
            </div>
            <span className="text-[10px] mt-0.5 tracking-tight truncate max-w-[64px]">
              {item.label}
            </span>
          </a>
        );
      })}
    </div>
  );
}
