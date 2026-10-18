'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { MapPin, CheckCircle2, AlertTriangle, RefreshCw } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

interface LocationPickerProps {
  initialLat?: number;
  initialLng?: number;
  onLocationChange: (data: {
    lat: number;
    lng: number;
    districtName?: string;
    districtCode?: number;
    mahallaName?: string;
    mahallaSoato?: string;
    isValidLaunchZone: boolean;
  }) => void;
}

const ANDIJAN_CENTER: [number, number] = [72.3442, 40.7825];
const MAP_STYLE =
  process.env.NEXT_PUBLIC_MAP_STYLE_URL || 'https://tiles.openfreemap.org/styles/bright';

export default function LocationPickerMap({
  initialLat = 40.7825,
  initialLng = 72.3442,
  onLocationChange,
}: LocationPickerProps) {
  const mapContainer = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);

  const { language } = useLanguage();

  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: initialLat,
    lng: initialLng,
  });
  const [checking, setChecking] = useState(false);
  const [geoResult, setGeoResult] = useState<{
    found: boolean;
    isLaunchZone: boolean;
    districtName?: string;
    districtCode?: number;
    mahallaName?: string;
    mahallaSoato?: string;
  } | null>(null);

  // Reverse geocode point with PostGIS Point-in-polygon
  const lookupLocation = async (lat: number, lng: number) => {
    setChecking(true);
    try {
      const res = await fetch(`/api/geo/lookup?lat=${lat}&lng=${lng}`);
      if (res.ok) {
        const data = await res.json();
        const isLaunch = data.found && data.district?.isLaunchZone;
        const result = {
          found: data.found,
          isLaunchZone: !!isLaunch,
          districtName: data.district?.name,
          districtCode: data.district?.code,
          mahallaName: data.mahalla?.name,
          mahallaSoato: data.mahalla?.soatoCode,
        };
        setGeoResult(result);

        onLocationChange({
          lat,
          lng,
          districtName: result.districtName,
          districtCode: result.districtCode,
          mahallaName: result.mahallaName,
          mahallaSoato: result.mahallaSoato,
          isValidLaunchZone: result.isLaunchZone,
        });
      } else {
        setGeoResult({ found: false, isLaunchZone: false });
        onLocationChange({ lat, lng, isValidLaunchZone: false });
      }
    } catch {
      setGeoResult({ found: false, isLaunchZone: false });
      onLocationChange({ lat, lng, isValidLaunchZone: false });
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    if (!mapContainer.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: mapContainer.current,
      style: MAP_STYLE,
      center: [coords.lng, coords.lat],
      zoom: 14,
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: true }), 'top-right');
    mapRef.current = map;

    // Draggable Pin
    const marker = new maplibregl.Marker({ draggable: true, color: '#C9452A' })
      .setLngLat([coords.lng, coords.lat])
      .addTo(map);

    markerRef.current = marker;

    marker.on('dragend', () => {
      const lngLat = marker.getLngLat();
      setCoords({ lat: lngLat.lat, lng: lngLat.lng });
      lookupLocation(lngLat.lat, lngLat.lng);
    });

    map.on('click', (e) => {
      marker.setLngLat(e.lngLat);
      setCoords({ lat: e.lngLat.lat, lng: e.lngLat.lng });
      lookupLocation(e.lngLat.lat, e.lngLat.lng);
    });

    // Initial lookup
    lookupLocation(coords.lat, coords.lng);

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  return (
    <div className="space-y-3">
      {/* Real-time PostGIS PIP Result Pill */}
      {checking ? (
        <div className="p-3 bg-stone-50 border border-stone-200 rounded-2xl text-xs flex items-center gap-2 text-stone-600">
          <RefreshCw className="w-4 h-4 animate-spin text-[#1E3A2F]" />
          <span>{language === 'ru' ? 'Определение района и махалли...' : 'Tuman va mahalla aniqlanmoqda...'}</span>
        </div>
      ) : geoResult?.isLaunchZone ? (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs flex items-center gap-2 text-emerald-900">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <div>
            <span className="font-bold">
              {language === 'ru' ? 'Зона запуска подтверждена: ' : 'Ishga tushirish hududi: '}
            </span>
            <span>
              {geoResult.districtName}
              {geoResult.mahallaName ? `, ${geoResult.mahallaName}` : ''}
            </span>
          </div>
        </div>
      ) : (
        <div className="p-3 bg-red-50 border border-red-200 rounded-2xl text-xs flex items-center gap-2 text-red-900">
          <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
          <div>
            <div className="font-black">
              {language === 'ru' ? 'Вне зоны запуска сервиса!' : 'Xizmat ishga tushmagan hudud!'}
            </div>
            <div className="text-[11px] text-red-700">
              {language === 'ru'
                ? 'Регистрация заведений на этапе пилота доступна только в Андижанской области.'
                : 'Ushbu bosqichda faqat Andijon viloyatidagi oshxona va do‘konlar qabul qilinadi.'}
            </div>
          </div>
        </div>
      )}

      {/* Map Viewport for Location Picking */}
      <div className="relative h-[320px] rounded-2xl overflow-hidden border border-stone-200 shadow-inner bg-stone-100">
        <div ref={mapContainer} className="absolute inset-0 w-full h-full" />
      </div>

      <div className="text-[11px] text-stone-500 flex items-center justify-between px-1">
        <span>{language === 'ru' ? 'Кликните на карту или перетащите маркер' : 'Xaritaga bosing yoki belgini suring'}</span>
        <span className="font-mono text-[10px]">
          {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
        </span>
      </div>
    </div>
  );
}
