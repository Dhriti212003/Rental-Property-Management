import type { PaginationMeta } from "./pagination";

export type UnitType =
  | "STUDIO"
  | "1BHK"
  | "2BHK"
  | "3BHK"
  | "4BHK"
  | "OFFICE"
  | "SHOP"
  | "OTHER";

export type UnitStatus =
  | "AVAILABLE"
  | "RESERVED"
  | "OCCUPIED"
  | "MAINTENANCE"
  | "INACTIVE";

export type UnitAreaUnit = "SQFT" | "SQM";

export interface UnitArea {
  value: number;
  unit: UnitAreaUnit;
}

export interface UnitImage {
  url: string;
  publicId: string | null;
  caption: string | null;
}

export interface Unit {
  id: string;
  workspaceId: string;
  propertyId: string;
  unitNumber: string;
  unitType: UnitType;
  floor: number | null;
  bedrooms: number;
  bathrooms: number;
  area: UnitArea | null;
  monthlyRent: number;
  securityDeposit: number;
  currency: string;
  amenities: string[];
  status: UnitStatus;
  description: string | null;
  images: UnitImage[];
  isArchived: boolean;
  archivedAt: string | null;
  createdBy: string | null;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UnitImageInput {
  url: string;
  publicId?: string;
  caption?: string;
}

export interface CreateUnitInput {
  unitNumber: string;
  unitType: UnitType;
  floor?: number | null;
  bedrooms?: number;
  bathrooms?: number;
  area?: UnitArea;
  monthlyRent: number;
  securityDeposit?: number;
  currency?: string;
  amenities?: string[];
  status?: "AVAILABLE" | "INACTIVE" | "MAINTENANCE";
  description?: string;
  images?: UnitImageInput[];
}

export interface UpdateUnitInput {
  unitNumber?: string;
  unitType?: UnitType;
  floor?: number | null;
  bedrooms?: number;
  bathrooms?: number;
  area?: UnitArea;
  monthlyRent?: number;
  securityDeposit?: number;
  currency?: string;
  amenities?: string[];
  description?: string | null;
  images?: UnitImageInput[];
}

// Unified shape emitted by UnitForm, adapted by the property details page.
export interface UnitFormPayload {
  unitNumber: string;
  unitType: UnitType;
  floor: number | null;
  bedrooms: number;
  bathrooms: number;
  area?: UnitArea;
  monthlyRent: number;
  securityDeposit: number;
  currency: string;
  amenities: string[];
  description?: string | null;
  images?: UnitImageInput[];
  status?: "AVAILABLE" | "INACTIVE" | "MAINTENANCE";
}

export interface ListUnitParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: UnitStatus;
  unitType?: UnitType;
  sort?: "createdAt" | "updatedAt" | "unitNumber" | "monthlyRent";
  order?: "asc" | "desc";
}

export interface ListUnitsResponse {
  success: boolean;
  units: Unit[];
  pagination: PaginationMeta;
}

export interface UnitResponse {
  success: boolean;
  unit: Unit;
}

export interface UnitMutationResponse {
  success: boolean;
  message: string;
  unit: Unit;
}
