'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  MapPin,
  Search,
  Store,
  Phone,
  ChevronRight,
  Compass,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

export interface VenueItem {
  id: string;
  businessName: string;
  category: string;
  city: string;
  district: string;
  address: string;
  phone: string;
  bannerImage?: string;
  latitude: number;
  longitude: number;
  distance_meters: number;
  totalSurplusQuantity: number;
  activeListingsCount: number;
  availabilityStatus: 'HIGH' | 'LOW' | 'SOLD_OUT';
  badgeColor: string;
}

const ANDIJAN_CENTER: [number, number] = [72.3442, 40.7825]; // [lng, lat]
const MAP_STYLE =
  process.env.NEXT_PUBLIC_MAP_STYLE_URL || 'https://tiles.openfreemap.org/styles/bright';

export default function StoreMap() {
  const mapContainer = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const userMarkerRef = useRef<maplibregl.Marker | null>(null);

  const { language } = useLanguage();

  const [venues, setVenues] = useState<VenueItem[]>([]);
  const [selectedVenueId, setSelectedVenueId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [geoError, setGeoError] = useState<string | null>(null);

  // Filters
  const [selectedDistrict, setSelectedDistrict] = useState<string>('All');
  const [selectedMahalla, setSelectedMahalla] = useState<string>('All');
  const [selectedRadius, setSelectedRadius] = useState<number>(10000); // 10km default
  const [searchQuery, setSearchQuery] = useState('');
  const [districtsList, setDistrictsList] = useState<Array<{ code: number; name: string }>>([]);
  const [mahallasList, setMahallasList] = useState<Array<{ id: string; name: string }>>([]);

  // Load districts list for filter dropdown
  useEffect(() => {
    fetch('/api/geo/districts')
      .then((r) => r.json())
      .then((data) => {
        if (data.districts) setDistrictsList(data.districts);
      })
      .catch(() => {});
  }, []);

  // Load mahallas list when district changes
  useEffect(() => {
    if (!selectedDistrict || selectedDistrict === 'All') {
      setMahallasList([]);
      setSelectedMahalla('All');
      return;
    }
    const dist = districtsList.find((d) => d.name === selectedDistrict);
    if (dist) {
      fetch(`/api/geo/mahallas?districtCode=${dist.code}`)
        .then((r) => r.json())
        .then((data) => {
          if (data.mahallas) setMahallasList(data.mahallas);
        })
        .catch(() => {});
    }
  }, [selectedDistrict, districtsList]);

  // Fetch venues
  const fetchVenues = useCallback(async () => {
    setLoading(true);
    try {
      let url = '/api/geo/venues?';
      if (userLocation) {
        url += `lat=${userLocation.lat}&lng=${userLocation.lng}&radius=${selectedRadius}&`;
      }
      if (selectedDistrict && selectedDistrict !== 'All') {
        url += `district=${encodeURIComponent(selectedDistrict)}&`;
      }
      if (selectedMahalla && selectedMahalla !== 'All') {
        url += `mahalla=${encodeURIComponent(selectedMahalla)}&`;
      }

      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setVenues(data.venues || []);
      }
    } catch (err) {
      console.error('Failed to load venues for map:', err);
    } finally {
      setLoading(false);
    }
  }, [userLocation, selectedRadius, selectedDistrict, selectedMahalla]);

  useEffect(() => {
    fetchVenues();
  }, [fetchVenues]);

  // Initialize MapLibre
  useEffect(() => {
    if (!mapContainer.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: mapContainer.current,
      style: MAP_STYLE,
      center: ANDIJAN_CENTER,
      zoom: 12.5,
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

    map.on('load', () => {
      // 1. Venues Clustered GeoJSON Source
      map.addSource('venues', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
        cluster: true,
        clusterMaxZoom: 14,
        clusterRadius: 50,
      });

      // Cluster circle layer
      map.addLayer({
        id: 'clusters',
        type: 'circle',
        source: 'venues',
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': [
            'step',
            ['get', 'point_count'],
            '#1E3A2F', // Default emerald
            5,
            '#0F766E',
            10,
            '#C9452A', // Accent red for large clusters
          ],
          'circle-radius': ['step', ['get', 'point_count'], 18, 5, 24, 10, 30],
          'circle-stroke-width': 3,
          'circle-stroke-color': '#FFFFFF',
        },
      });

      // Cluster count label
      map.addLayer({
        id: 'cluster-count',
        type: 'symbol',
        source: 'venues',
        filter: ['has', 'point_count'],
        layout: {
          'text-field': '{point_count_abbreviated}',
          'text-font': ['Open Sans Bold'],
          'text-size': 12,
        },
        paint: {
          'text-color': '#FFFFFF',
        },
      });

      // Individual venue pins with availability color badge
      map.addLayer({
        id: 'unclustered-point',
        type: 'circle',
        source: 'venues',
        filter: ['!', ['has', 'point_count']],
        paint: {
          'circle-color': ['get', 'badgeColor'],
          'circle-radius': 8,
          'circle-stroke-width': 2.5,
          'circle-stroke-color': '#FFFFFF',
        },
      });

      // Click to zoom on cluster
      map.on('click', 'clusters', async (e) => {
        const features = map.queryRenderedFeatures(e.point, { layers: ['clusters'] });
        const clusterId = features[0].properties.cluster_id;
        const source = map.getSource('venues') as maplibregl.GeoJSONSource;
        const zoom = await source.getClusterExpansionZoom(clusterId);
        const coords = (features[0].geometry as any).coordinates;
        map.easeTo({ center: coords, zoom: zoom });
      });

      // Click on individual venue pin
      map.on('click', 'unclustered-point', (e) => {
        if (!e.features || !e.features[0]) return;
        const feature = e.features[0];
        const props = feature.properties;
        const coords = (feature.geometry as any).coordinates.slice();

        setSelectedVenueId(props.id);

        const statusLabel =
          props.availabilityStatus === 'HIGH'
            ? language === 'ru' ? 'Много порций' : 'Ko‘p qoldiq'
            : props.availabilityStatus === 'LOW'
            ? language === 'ru' ? 'Мало порций' : 'Kam qoldi'
            : language === 'ru' ? 'Распродано' : 'Tugagan';

        const popupHtml = `
          <div style="padding: 10px; font-family: sans-serif; font-size: 12px; color: #1c1917; max-width: 220px;">
            <div style="font-weight: 800; font-size: 14px; margin-bottom: 4px; color: #1E3A2F;">${props.businessName}</div>
            <div style="color: #78716c; font-size: 11px; margin-bottom: 6px;">${props.category} • ${props.address}</div>
            <div style="display: flex; align-items: center; justify-content: space-between; margin-top: 8px;">
              <span style="background: ${props.badgeColor}; color: white; padding: 2px 8px; border-radius: 12px; font-weight: bold; font-size: 10px;">
                ${statusLabel} (${props.totalSurplusQuantity})
              </span>
              <a href="/marketplace?q=${encodeURIComponent(props.businessName)}" style="color: #C9452A; font-weight: bold; text-decoration: none;">
                ${language === 'ru' ? 'Меню ➔' : 'Takliflar ➔'}
              </a>
            </div>
          </div>
        `;

        new maplibregl.Popup({ offset: 12 }).setLngLat(coords).setHTML(popupHtml).addTo(map);
      });

      map.on('mouseenter', 'clusters', () => (map.getCanvas().style.cursor = 'pointer'));
      map.on('mouseleave', 'clusters', () => (map.getCanvas().style.cursor = ''));
      map.on('mouseenter', 'unclustered-point', () => (map.getCanvas().style.cursor = 'pointer'));
      map.on('mouseleave', 'unclustered-point', () => (map.getCanvas().style.cursor = ''));

      // 2. Dynamic PostGIS BBox Mahalla boundaries layer
      map.addSource('mahallas-bbox', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });

      map.addLayer({
        id: 'mahallas-bbox-line',
        type: 'line',
        source: 'mahallas-bbox',
        paint: {
          'line-color': '#1E3A2F',
          'line-width': 1,
          'line-opacity': 0.35,
          'line-dasharray': [2, 2],
        },
      });

      // Update BBox mahallas when map moves
      const updateBBoxMahallas = async () => {
        if (!mapRef.current) return;
        const bounds = mapRef.current.getBounds();
        const bbox = [
          bounds.getWest().toFixed(4),
          bounds.getSouth().toFixed(4),
          bounds.getEast().toFixed(4),
          bounds.getNorth().toFixed(4),
        ].join(',');

        try {
          const res = await fetch(`/api/geo/mahallas?bbox=${bbox}`);
          if (res.ok) {
            const geo = await res.json();
            const src = mapRef.current.getSource('mahallas-bbox') as maplibregl.GeoJSONSource;
            if (src) src.setData(geo);
          }
        } catch {}
      };

      map.on('moveend', updateBBoxMahallas);
      updateBBoxMahallas();
    });

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [language]);

  // Update map source when venues change
  useEffect(() => {
    if (!mapRef.current) return;
    const map = mapRef.current;
    if (!map.isStyleLoaded()) return;

    const source = map.getSource('venues') as maplibregl.GeoJSONSource;
    if (!source) return;

    const featureCollection = {
      type: 'FeatureCollection',
      features: venues
        .filter((v) => v.latitude && v.longitude)
        .map((v) => ({
          type: 'Feature',
          id: v.id,
          geometry: {
            type: 'Point',
            coordinates: [v.longitude, v.latitude],
          },
          properties: {
            id: v.id,
            businessName: v.businessName,
            category: v.category,
            address: v.address,
            phone: v.phone,
            distance_meters: v.distance_meters,
            totalSurplusQuantity: v.totalSurplusQuantity,
            activeListingsCount: v.activeListingsCount,
            availabilityStatus: v.availabilityStatus,
            badgeColor: v.badgeColor,
          },
        })),
    };

    source.setData(featureCollection as any);
  }, [venues]);

  // Handle fly-to venue from list
  const handleSelectVenue = (venue: VenueItem) => {
    setSelectedVenueId(venue.id);
    if (mapRef.current && venue.longitude && venue.latitude) {
      mapRef.current.flyTo({
        center: [venue.longitude, venue.latitude],
        zoom: 15,
        essential: true,
      });
    }
  };

  // Browser Geolocation with graceful fallback
  const requestUserLocation = () => {
    setGeoError(null);
    if (!navigator.geolocation) {
      setGeoError(
        language === 'ru'
          ? 'Геолокация не поддерживается вашим браузером. Пожалуйста, выберите район вручную.'
          : 'Brauzeringizda geolokatsiya qo‘llab-quvvatlanmaydi. Tuman bo‘yicha tanlang.'
      );
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setUserLocation({ lat: latitude, lng: longitude });

        if (mapRef.current) {
          mapRef.current.flyTo({
            center: [longitude, latitude],
            zoom: 14,
            essential: true,
          });

          // Add or move user marker
          if (userMarkerRef.current) {
            userMarkerRef.current.setLngLat([longitude, latitude]);
          } else {
            const el = document.createElement('div');
            el.className = 'w-4 h-4 rounded-full bg-blue-600 ring-4 ring-blue-300 animate-pulse';
            userMarkerRef.current = new maplibregl.Marker({ element: el })
              .setLngLat([longitude, latitude])
              .addTo(mapRef.current);
          }
        }
      },
      (err) => {
        console.warn('Geolocation denied or unavailable:', err.message);
        setGeoError(
          language === 'ru'
            ? 'Доступ к геолокации запрещён. Пожалуйста, используйте фильтр по районам ниже.'
            : 'Geolokatsiyaga ruxsat berilmadi. Iltimos, tumanlar filtridan foydalaning.'
        );
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const filteredVenues = venues.filter((v) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      v.businessName.toLowerCase().includes(q) ||
      v.category.toLowerCase().includes(q) ||
      v.address.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4">
      {/* Geolocation Notice / Error Banner */}
      {geoError && (
        <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl p-3.5 text-xs flex items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{geoError}</span>
          </div>
          <button
            onClick={() => setGeoError(null)}
            className="text-amber-800 font-bold hover:underline shrink-0"
          >
            ✕
          </button>
        </div>
      )}

      {/* Map Control Bar */}
      <div className="bg-white rounded-3xl p-4 border border-[#E8E3D9] shadow-xs flex flex-wrap items-center justify-between gap-3 text-stone-900">
        <div className="flex items-center gap-2 flex-1 min-w-[240px]">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
            <input
              type="text"
              aria-label={language === 'ru' ? 'Поиск заведения или блюда' : 'Do‘kon yoki taom qidirish'}
              placeholder={language === 'ru' ? 'Поиск заведения или блюда...' : 'Do‘kon yoki taom qidirish...'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-stone-50 border border-stone-200 focus:outline-hidden focus:border-[#1E3A2F]"
            />
          </div>

          <button
            onClick={requestUserLocation}
            className="btn-accent px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs shrink-0"
            title="Geolokatsiyani aniqlash"
            aria-label="Geolokatsiyani aniqlash"
          >
            <Compass className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">
              {language === 'ru' ? 'Рядом со мной' : 'Yaqinimda'}
            </span>
          </button>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 text-xs">
          {/* District Selector */}
          <select
            id="map-district-select"
            aria-label={language === 'ru' ? 'Выбрать район' : 'Tumanni tanlash'}
            value={selectedDistrict}
            onChange={(e) => setSelectedDistrict(e.target.value)}
            className="p-2 bg-stone-50 border border-stone-200 rounded-xl font-medium text-stone-800"
          >
            <option value="All">{language === 'ru' ? 'Все районы' : 'Barcha tumanlar'}</option>
            {districtsList.map((d) => (
              <option key={d.code} value={d.name}>
                {d.name}
              </option>
            ))}
          </select>

          {/* Mahalla Selector */}
          {mahallasList.length > 0 && (
            <select
              id="map-mahalla-select"
              aria-label={language === 'ru' ? 'Выбрать махаллю' : 'Mahallani tanlash'}
              value={selectedMahalla}
              onChange={(e) => setSelectedMahalla(e.target.value)}
              className="p-2 bg-stone-50 border border-stone-200 rounded-xl font-medium text-stone-800 max-w-[160px]"
            >
              <option value="All">{language === 'ru' ? 'Все махалли' : 'Barcha mahallalar'}</option>
              {mahallasList.map((m) => (
                <option key={m.id} value={m.name}>
                  {m.name}
                </option>
              ))}
            </select>
          )}

          {/* Radius Selector */}
          {userLocation && (
            <select
              id="map-radius-select"
              aria-label={language === 'ru' ? 'Выбрать радиус поиска' : 'Qidiruv radiusini tanlash'}
              value={selectedRadius}
              onChange={(e) => setSelectedRadius(Number(e.target.value))}
              className="p-2 bg-stone-50 border border-stone-200 rounded-xl font-medium text-stone-800"
            >
              <option value={1000}>1 km</option>
              <option value={2500}>2.5 km</option>
              <option value={5000}>5 km</option>
              <option value={10000}>10 km</option>
            </select>
          )}

          <div className="hidden md:flex items-center gap-3 pl-2 border-l border-stone-200 text-[11px] font-bold text-stone-600">
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]"></span>
              {language === 'ru' ? 'Много' : 'Ko‘p'}
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]"></span>
              {language === 'ru' ? 'Мало' : 'Kam'}
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444]"></span>
              {language === 'ru' ? 'Нет' : 'Tugagan'}
            </span>
          </div>
        </div>
      </div>

      {/* Main Map + Synchronized Sidebar Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Synchronized Venue Cards List */}
        <div className="order-2 lg:order-1 space-y-3 max-h-[560px] overflow-y-auto pr-1">
          <div className="flex items-center justify-between text-xs font-bold text-stone-600 px-1">
            <span>
              {language === 'ru' ? 'Заведения-партнёры' : 'Hamkor oshxona va do‘konlar'} ({filteredVenues.length})
            </span>
            <span className="text-[10px] text-stone-400">MapLibre + OpenFreeMap</span>
          </div>

          {loading ? (
            <div className="p-8 text-center text-xs text-stone-500">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[#1E3A2F]" />
              {language === 'ru' ? 'Загрузка заведений...' : 'Do‘konlar yuklanmoqda...'}
            </div>
          ) : filteredVenues.length === 0 ? (
            <div className="p-8 text-center bg-white rounded-3xl border border-stone-200 text-xs text-stone-500 space-y-2">
              <Store className="w-8 h-8 mx-auto text-stone-300" />
              <div>{language === 'ru' ? 'В этом районе нет активных заведений' : 'Bu hududda do‘konlar topilmadi'}</div>
            </div>
          ) : (
            filteredVenues.map((v) => {
              const isSelected = selectedVenueId === v.id;
              return (
                <div
                  key={v.id}
                  onClick={() => handleSelectVenue(v)}
                  className={`p-4 rounded-3xl border transition-all cursor-pointer bg-white ${
                    isSelected
                      ? 'border-[#1E3A2F] ring-2 ring-[#1E3A2F]/20 shadow-md bg-stone-50'
                      : 'border-[#E8E3D9] hover:border-stone-400 shadow-xs'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-black text-[#1E3A2F]">{v.businessName}</div>
                      <div className="text-[11px] text-stone-500 mt-0.5">{v.category} • {v.district}</div>
                    </div>
                    <span
                      style={{ backgroundColor: v.badgeColor }}
                      className="text-[10px] text-white font-bold px-2 py-0.5 rounded-full shrink-0"
                    >
                      {v.totalSurplusQuantity} {language === 'ru' ? 'остатков' : 'qoldiq'}
                    </span>
                  </div>

                  <div className="mt-2 text-[11px] text-stone-600 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                    <span className="truncate">{v.address}</span>
                  </div>

                  {v.distance_meters > 0 && (
                    <div className="mt-1 text-[10px] text-stone-400 font-bold">
                      {v.distance_meters} m {language === 'ru' ? 'от вас' : 'masofada'}
                    </div>
                  )}

                  <div className="mt-3 pt-2.5 border-t border-stone-100 flex items-center justify-between">
                    <a
                      href={`/marketplace?q=${encodeURIComponent(v.businessName)}`}
                      className="text-xs font-bold text-[#C9452A] hover:underline flex items-center gap-0.5"
                    >
                      <span>{language === 'ru' ? 'Смотреть скидки' : 'Takliflarni ko‘rish'}</span>
                      <ChevronRight className="w-3 h-3" />
                    </a>

                    <a
                      href={`tel:${v.phone}`}
                      className="text-stone-400 hover:text-stone-700 p-1"
                      title={v.phone}
                    >
                      <Phone className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* MapLibre WebGL Viewport */}
        <div className="order-1 lg:order-2 lg:col-span-2 relative min-h-[420px] lg:min-h-[560px] rounded-3xl overflow-hidden border border-[#E8E3D9] shadow-sm bg-stone-100">
          <div ref={mapContainer} className="absolute inset-0 w-full h-full" />
          <div
            data-testid="map-attribution"
            className="absolute bottom-1 right-1 z-10 bg-white/90 backdrop-blur-xs text-[10px] text-stone-600 px-2 py-0.5 rounded shadow-xs pointer-events-auto"
          >
            © <a href="https://openfreemap.org" target="_blank" rel="noopener noreferrer" className="hover:underline">OpenFreeMap</a> | © <a href="https://openmaptiles.org" target="_blank" rel="noopener noreferrer" className="hover:underline">OpenMapTiles</a> | © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="hover:underline">OpenStreetMap</a>
          </div>
        </div>
      </div>
    </div>
  );
}
