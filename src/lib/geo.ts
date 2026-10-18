export interface DistrictItem {
  code: number;
  name: string;
  nameUz?: string;
  nameRu?: string;
  regionName?: string;
  isLaunchZone?: boolean;
}

export const ANDIJAN_REGION_NAME = 'Andijon viloyati';

export const ANDIJAN_DISTRICTS: string[] = [
  'All Districts',
  'Andijon shahri',
  'Asaka tumani',
  'Xonobod shahri',
  'Andijon tumani',
  'Oltinko‘l tumani',
  'Baliqchi tumani',
  'Bo‘ston tumani',
  'Buloqboshi tumani',
  'Izboskan tumani',
  'Jalaquduq tumani',
  'Marhamat tumani',
  'Paxtaobod tumani',
  'Shahrixon tumani',
  'Ulug‘nor tumani',
  'Xo‘jaobod tumani',
  'Qo‘rg‘ontepa tumani',
];

export const CITIES_AND_DISTRICTS: Record<string, string[]> = {
  [ANDIJAN_REGION_NAME]: ANDIJAN_DISTRICTS,
};

export async function fetchDistricts(): Promise<DistrictItem[]> {
  try {
    const res = await fetch('/api/geo/districts');
    if (!res.ok) throw new Error('Failed to fetch districts');
    const data = await res.json();
    return data.districts || [];
  } catch {
    return ANDIJAN_DISTRICTS.filter((d) => d !== 'All Districts').map((name, idx) => ({
      code: 1703200 + idx,
      name,
      regionName: ANDIJAN_REGION_NAME,
      isLaunchZone: name.includes('Andijon shahri') || name.includes('Asaka'),
    }));
  }
}
