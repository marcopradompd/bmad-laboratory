/**
 * uGet — Serviço de Busca de Endereços & Geocodificação Multi-Unidade (Módulo 8)
 * - Provedor padrão gratuito: OpenStreetMap / Nominatim (sem necessidade de chave)
 * - Provedor opcional de alta precisão: Google Places Text Search (via GOOGLE_MAPS_API_KEY)
 * - Cache persistente por parceiro + cidade/estado para evitar consultas repetidas
 * - Suporte a múltiplas unidades físicas (lojas/filiais) por parceiro para o motor Haversine/Push
 */
import crypto from 'node:crypto';
import { env } from '../config/env.ts';
import { catalogStore } from '../repositories/catalogStore.ts';
import { sanitizeText } from '../security/owaspGuard.ts';
import type { PartnerUnitRecord } from '../types/catalog.ts';

export interface GeocodedPlace {
  unitName: string;
  address: string;
  neighborhood: string;
  city: string;
  state: string;
  lat: number;
  lon: number;
  provider: 'google_places' | 'nominatim' | 'fallback';
}

export interface GeocodingProvider {
  searchPlaces(query: {
    partnerName: string;
    city: string;
    state: string;
    maxResults?: number;
  }): Promise<GeocodedPlace[]>;
}

const GEOCODE_TIMEOUT_MS = 5000;
const geocodeCache = new Map<string, GeocodedPlace[]>();

function cacheKey(partnerName: string, city: string, state: string): string {
  return `${partnerName.trim().toLowerCase()}|${city.trim().toLowerCase()}|${state.trim().toLowerCase()}`;
}

async function searchGooglePlaces(
  partnerName: string,
  city: string,
  state: string,
  maxResults: number
): Promise<GeocodedPlace[]> {
  if (!env.googleMapsApiKey) return [];
  const q = encodeURIComponent(`${partnerName} ${city} ${state} Brasil`);
  const url = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${q}&language=pt-BR&key=${encodeURIComponent(env.googleMapsApiKey)}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GEOCODE_TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      status?: string;
      results?: Array<{
        name?: string;
        formatted_address?: string;
        geometry?: { location?: { lat?: number; lng?: number } };
      }>;
    };
    if (!Array.isArray(data.results)) return [];
    const places: GeocodedPlace[] = [];
    for (const item of data.results.slice(0, maxResults)) {
      const lat = Number(item.geometry?.location?.lat);
      const lon = Number(item.geometry?.location?.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
      const addr = sanitizeText(item.formatted_address || `${city}, ${state}`, 140);
      const parts = addr.split(',').map((s) => s.trim());
      places.push({
        unitName: sanitizeText(item.name || `Unidade ${partnerName}`, 80),
        address: addr,
        neighborhood: sanitizeText(parts[1] || city, 60),
        city,
        state,
        lat,
        lon,
        provider: 'google_places'
      });
    }
    return places;
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

async function searchNominatim(
  partnerName: string,
  city: string,
  state: string,
  maxResults: number
): Promise<GeocodedPlace[]> {
  const q = encodeURIComponent(`${partnerName}, ${city}, ${state}, Brasil`);
  const url = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=${maxResults}&q=${q}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GEOCODE_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'uGet-GeoLocator/1.0 (+https://uget.app)',
        'Accept-Language': 'pt-BR,pt;q=0.9'
      }
    });
    if (!res.ok) return [];
    const rows = (await res.json()) as Array<{
      display_name?: string;
      name?: string;
      lat?: string;
      lon?: string;
      address?: {
        road?: string;
        house_number?: string;
        suburb?: string;
        neighbourhood?: string;
        city?: string;
        town?: string;
        state?: string;
      };
    }>;
    if (!Array.isArray(rows)) return [];
    const places: GeocodedPlace[] = [];
    for (const row of rows.slice(0, maxResults)) {
      const lat = Number(row.lat);
      const lon = Number(row.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
      const road = row.address?.road || '';
      const num = row.address?.house_number ? `, ${row.address.house_number}` : '';
      const neighborhood = row.address?.suburb || row.address?.neighbourhood || city;
      const address = road
        ? sanitizeText(`${road}${num}`, 120)
        : sanitizeText((row.display_name || `${city}, ${state}`).split(',').slice(0, 2).join(', '), 120);
      places.push({
        unitName: sanitizeText(row.name || `Unidade ${neighborhood}`, 80),
        address,
        neighborhood: sanitizeText(neighborhood, 60),
        city: sanitizeText(row.address?.city || row.address?.town || city, 50),
        state: sanitizeText(state, 4),
        lat,
        lon,
        provider: 'nominatim'
      });
    }
    return places;
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export const defaultGeocodingProvider: GeocodingProvider = {
  async searchPlaces({ partnerName, city, state, maxResults = 3 }) {
    if (env.googleMapsApiKey) {
      const googleHits = await searchGooglePlaces(partnerName, city, state, maxResults);
      if (googleHits.length > 0) return googleHits;
    }
    return searchNominatim(partnerName, city, state, maxResults);
  }
};

let activeGeocodingProvider: GeocodingProvider = defaultGeocodingProvider;

export function setGeocodingProvider(provider: GeocodingProvider): void {
  activeGeocodingProvider = provider;
}

export function resetGeocodingProvider(): void {
  activeGeocodingProvider = defaultGeocodingProvider;
  geocodeCache.clear();
}

export function clearGeocodingCacheForTests(): void {
  geocodeCache.clear();
}

/**
 * Busca endereços físicos do parceiro (com cache) e persiste todas as unidades
 * encontradas em `catalogStore` para uso imediato no Geofencing & Push HA.
 */
export async function geocodeAndPersistPartnerUnits(params: {
  partnerId: string;
  partnerName: string;
  city?: string;
  state?: string;
  sourceHostname?: string;
  forceRefresh?: boolean;
}): Promise<{ units: PartnerUnitRecord[]; fromCache: boolean; provider: string }> {
  const city = params.city || env.defaultCity;
  const state = params.state || env.defaultState;

  // Se o parceiro já possui unidades reais geocodificadas (não genéricas) e não é forceRefresh, reutiliza sem chamar API externa!
  const existingUnits = catalogStore.listUnitsByPartner(params.partnerId);
  const hasRealUnits =
    existingUnits.length > 0 &&
    !existingUnits.every((u) => u.address.startsWith('Atendimento via '));
  if (hasRealUnits && !params.forceRefresh) {
    return { units: existingUnits, fromCache: true, provider: 'store_cache' };
  }

  const key = cacheKey(params.partnerName, city, state);
  let places = !params.forceRefresh ? geocodeCache.get(key) : undefined;
  let fromCache = Boolean(places);

  if (!places) {
    places = await activeGeocodingProvider.searchPlaces({
      partnerName: params.partnerName,
      city,
      state,
      maxResults: 4
    });
    if (places.length > 0) {
      geocodeCache.set(key, places);
    }
  }

  if (places.length === 0) {
    // Fallback contextual determinístico caso o parceiro seja 100% online ou API externa indisponível
    const fallbackUnit: PartnerUnitRecord = {
      id: existingUnits[0]?.id || `unit-geo-${crypto.randomBytes(3).toString('hex')}`,
      partnerId: params.partnerId,
      unitName: `Unidade ${city}`,
      address: params.sourceHostname ? `Atendimento via ${params.sourceHostname}` : `${city}, ${state}`,
      neighborhood: city === 'Salvador' ? 'Barra' : city,
      city,
      state,
      lat: -13.0085,
      lon: -38.5312
    };
    const saved = catalogStore.replacePartnerUnits(params.partnerId, [fallbackUnit]);
    return { units: saved, fromCache, provider: 'fallback' };
  }

  const unitRecords: PartnerUnitRecord[] = places.map((place, idx) => ({
    id: `unit-geo-${crypto.createHash('sha1').update(`${params.partnerId}:${place.lat.toFixed(4)}:${place.lon.toFixed(4)}:${idx}`).digest('hex').slice(0, 10)}`,
    partnerId: params.partnerId,
    unitName: place.unitName,
    address: place.address,
    neighborhood: place.neighborhood,
    city: place.city,
    state: place.state,
    lat: place.lat,
    lon: place.lon
  }));

  const saved = catalogStore.replacePartnerUnits(params.partnerId, unitRecords);
  return {
    units: saved,
    fromCache,
    provider: places[0].provider
  };
}
