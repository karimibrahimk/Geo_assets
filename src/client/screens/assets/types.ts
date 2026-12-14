import type { Status } from '../../query/useAssetQuery.ts';

/** A full asset record from `GET /api/assets/:id` (the API's AssetDto). */
export interface AssetDetail {
  id: number;
  number: string;
  name: string;
  categoryId: number;
  categoryNameAr: string;
  categoryNameEn: string;
  status: Status;
  lat: number;
  lng: number;
  notes: string | null;
  image: string | null;
  registeredOn: string;
  version: number;
}
