'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Flame, RefreshCw, Layers, Award } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

const ANDIJAN_CENTER: [number, number] = [72.3442, 40.7825];
const MAP_STYLE =
  process.env.NEXT_PUBLIC_MAP_STYLE_URL || 'https://tiles.openfreemap.org/styles/bright';

export default function AdminHeatmapMap() {
  const mapContainer = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);

  const { language } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState<{
    totalMahallas: number;
    totalRescuedMeals: number;
    totalRescuedKg: number;
  }>({ totalMahallas: 0, totalRescuedMeals: 0, totalRescuedKg: 0 });

  useEffect(() => {
    if (!mapContainer.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: mapContainer.current,
      style: MAP_STYLE,
      center: ANDIJAN_CENTER,
      attributionControl: false,
    });

    map.addControl(
      new maplibregl.AttributionControl({
        compact: false,
        customAttribution:
          '© <a href="https://openfreemap.org" target="_blank" rel="noopener noreferrer">OpenFreeMap</a> | © <a href="https://openmaptiles.org" target="_blank" rel="noopener noreferrer">OpenMapTiles</a> | © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
      }),
      'bottom-right'
    );

    map.addControl(new maplibregl.NavigationControl({ showCompass: true }), 'top-right');
    mapRef.current = map;

    map.on('load', async () => {
      try {
        const res = await fetch('/api/admin/metrics/heatmap');
        if (res.ok) {
          const data = await res.json();
          setMetrics(data.metrics || { totalMahallas: 0, totalRescuedMeals: 0, totalRescuedKg: 0 });

          // Add Mahallas Choropleth / Heat Source
          map.addSource('heatmap-mahallas', {
            type: 'geojson',
            data: data.heatmap,
          });

          // Polygon Fill layer colored by rescued food intensity
          map.addLayer({
            id: 'mahallas-heat-fill',
            type: 'fill',
            source: 'heatmap-mahallas',
            paint: {
              'fill-color': [
                'interpolate',
                ['linear'],
                ['get', 'heatWeight'],
                0, 'rgba(254, 240, 138, 0.4)', // Light yellow
                0.3, 'rgba(251, 146, 60, 0.6)', // Orange
                0.7, 'rgba(239, 68, 68, 0.7)',  // Red
                1.0, 'rgba(30, 58, 47, 0.85)'   // Deep emerald for peak food champions
              ],
              'fill-outline-color': '#1E3A2F',
            },
          });

          // Polygon Line boundary layer
          map.addLayer({
            id: 'mahallas-heat-line',
            type: 'line',
            source: 'heatmap-mahallas',
            paint: {
              'line-color': '#1E3A2F',
              'line-width': 1.5,
              'line-opacity': 0.7,
            },
          });

          // Interactive popup on hover/click
          map.on('click', 'mahallas-heat-fill', (e) => {
            if (!e.features || !e.features[0]) return;
            const f = e.features[0];
            const p = f.properties;

            new maplibregl.Popup()
              .setLngLat(e.lngLat)
              .setHTML(`
                <div style="font-family: sans-serif; font-size: 12px; padding: 6px;">
                  <div style="font-weight: 800; color: #1E3A2F; font-size: 13px;">${p.name}</div>
                  <div style="color: #78716c; font-size: 10px; margin-bottom: 6px;">${p.districtName}</div>
                  <div style="font-size: 11px;">🥗 <b>${p.rescuedMeals}</b> ${language === 'ru' ? 'порций спасено' : 'porsiya qutqarildi'}</div>
                  <div style="font-size: 11px;">⚖️ <b>${p.rescuedKg} kg</b> ${language === 'ru' ? 'органических отходов предотвращено' : 'oziq-ovqat isrofi oldi olindi'}</div>
                  <div style="font-size: 11px;">📦 <b>${p.completedOrders}</b> ${language === 'ru' ? 'заказов выполнено' : 'buyurtma yakunlandi'}</div>
                </div>
              `)
              .addTo(map);
          });

          map.on('mouseenter', 'mahallas-heat-fill', () => (map.getCanvas().style.cursor = 'pointer'));
          map.on('mouseleave', 'mahallas-heat-fill', () => (map.getCanvas().style.cursor = ''));
        }
      } catch (e) {
        console.error('Heatmap load error:', e);
      } finally {
        setLoading(false);
      }
    });

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [language]);

  return (
    <div className="space-y-4">
      {/* Top Stat Pills */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white rounded-2xl p-4 border border-[#E8E3D9] shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <Flame className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-stone-500 font-bold">
              {language === 'ru' ? 'Спасённые порции' : 'Qutqarilgan porsiyalar'}
            </div>
            <div className="text-lg font-black text-stone-900">{metrics.totalRescuedMeals}</div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-[#E8E3D9] shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-stone-500 font-bold">
              {language === 'ru' ? 'Предотвращено отходов' : 'Isrofdan saqlangan'}
            </div>
            <div className="text-lg font-black text-stone-900">{metrics.totalRescuedKg} kg</div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-[#E8E3D9] shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-stone-500 font-bold">
              {language === 'ru' ? 'Охвачено махаллей' : 'Faol mahallalar'}
            </div>
            <div className="text-lg font-black text-stone-900">{metrics.totalMahallas}</div>
          </div>
        </div>
      </div>

      {/* Heatmap Map Container */}
      <div className="relative h-[480px] rounded-3xl overflow-hidden border border-[#E8E3D9] shadow-sm bg-stone-100">
        <div ref={mapContainer} className="absolute inset-0 w-full h-full" />
        <div
          data-testid="map-attribution"
          className="absolute bottom-1 right-1 z-10 bg-white/90 backdrop-blur-xs text-[10px] text-stone-600 px-2 py-0.5 rounded shadow-xs pointer-events-auto"
        >
          © <a href="https://openfreemap.org" target="_blank" rel="noopener noreferrer" className="hover:underline">OpenFreeMap</a> | © <a href="https://openmaptiles.org" target="_blank" rel="noopener noreferrer" className="hover:underline">OpenMapTiles</a> | © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="hover:underline">OpenStreetMap</a>
        </div>
        {loading && (
          <div className="absolute inset-0 bg-white/70 backdrop-blur-xs flex items-center justify-center gap-2 text-xs font-bold text-stone-700 z-20">
            <RefreshCw className="w-4 h-4 animate-spin text-[#1E3A2F]" />
            <span>{language === 'ru' ? 'Построение тепловой карты по PostGIS...' : 'PostGIS issiqlik xaritasi tuzilmoqda...'}</span>
          </div>
        )}
      </div>
    </div>
  );
}
