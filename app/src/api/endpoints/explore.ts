import { api } from '../client';
import { unwrap, type Envelope } from '../unwrap';

export type NearbyDestination = {
  ref: string;
  name: string;
  lat: number;
  lon: number;
  category: string;
  region: string;
  summary: string;
  image_url: string;
  distance_km: number | null;
  starred: boolean;
  bookmark_id?: string;
};

export async function listNearbyDestinations(lat: number, lon: number, radiusKm = 25) {
  return unwrap(
    await api.GET('/api/v1/nearby-destinations', {
      params: { query: { lat, lon, radius_km: radiusKm } },
    }),
  ) as Envelope<{ items: NearbyDestination[] }>;
}

export type Region = { name: string; count: number };

export async function listRegions() {
  return unwrap(await api.GET('/api/v1/regions', {})) as Envelope<{ items: Region[] }>;
}

export async function listDestinationsByRegion(region: string) {
  return unwrap(
    // lat dan lon tidak dipakai bila region diisi.
    await api.GET('/api/v1/nearby-destinations', { params: { query: { region } } }),
  ) as Envelope<{ items: NearbyDestination[] }>;
}

export type Facility = {
  id: string;
  name: string;
  type: string;
  distance_km: number;
  has_emergency: boolean;
};

// Rute ini diteruskan dari core apa adanya, jadi tidak berbentuk envelope.
export async function listNearbyFacilities(lat: number, lon: number) {
  const res = await api.GET('/api/v1/facilities/nearby', {
    params: { query: { lat, lon, radius_km: 10 } },
  });
  if (res.error || !res.data) unwrap(res);
  return res.data as unknown as { items: Facility[]; partial: boolean };
}

export type BookmarkWithDestination = {
  id: string;
  ref: string;
  created_at: string;
  destination: {
    name: string;
    lat: number;
    lon: number;
    category: string;
    region: string;
    image_url: string;
  } | null;
};

export async function listBookmarksWithDestinations() {
  return unwrap(await api.GET('/api/v1/bookmarks', {})) as Envelope<{
    items: BookmarkWithDestination[];
  }>;
}

export async function addBookmark(ref: string): Promise<void> {
  const res = await api.POST('/api/v1/bookmarks', { body: { source: 'tourism', ref } });
  if (res.error) unwrap(res);
}

export async function deleteBookmark(id: string): Promise<void> {
  const res = await api.DELETE('/api/v1/bookmarks/{id}', { params: { path: { id } } });
  if (res.error) unwrap(res);
}

export async function getVisitGuide(
  ref: string,
  lat?: number,
  lon?: number,
  date?: string,
  activity?: string,
) {
  return unwrap(
    await api.GET('/api/v1/destinations/{ref}/visit-guide', {
      params: { path: { ref }, query: { lat, lon, date, activity } },
    }),
  ) as Envelope<unknown>;
}
