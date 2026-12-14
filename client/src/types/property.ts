import type { PaginationMeta } from "./pagination";
import type { UnitStatus } from "./unit";

export type PropertyType =
  | "APARTMENT"
  | "HOUSE"
  | "VILLA"
  | "COMMERCIAL"
  | "OFFICE"
  | "PG"
  | "OTHER";

export type PropertyStatus = "ACTIVE" | "INACTIVE" | "ARCHIVED";

export type PropertyListingStatus =
  | "DRAFT"
  | "UNLISTED"
  | "PUBLISHED"
  | "ARCHIVED";

export interface PropertyAddress {
  street: string | null;
  area: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string | null;
  latitude: number | null;
  longitude: number | null;
}

export interface PropertyImage {
  url: string;
  publicId: string | null;
  caption: string | null;
}

export interface Property {
  id: string;
  workspaceId: string;
  name: string;
  description: string | null;
  propertyType: PropertyType | null;
  address: PropertyAddress | null;
  amenities: string[];
  images: PropertyImage[];
  listingStatus: PropertyListingStatus;
  ownerUserId: string | null;
  createdBy: string | null;
  updatedBy: string | null;
  status: PropertyStatus;
  createdAt: string;
  updatedAt: string;
  unitCount?: number;
}

export interface PropertySummary {
  totalUnits: number;
  byStatus: Record<UnitStatus, number>;
  occupancyRate: number;
}

export interface PropertyAddressInput {
  street: string;
  area?: string;
  city: string;
  state: string;
  postalCode?: string;
  country: string;
  latitude?: number;
  longitude?: number;
}

export interface PropertyImageInput {
  url: string;
  publicId?: string;
  caption?: string;
}

export interface CreatePropertyInput {
  name: string;
  description?: string;
  propertyType: PropertyType;
  address: PropertyAddressInput;
  amenities?: string[];
  images?: PropertyImageInput[];
  ownerUserId?: string | null;
  listingStatus?: "DRAFT" | "UNLISTED";
  status?: "ACTIVE" | "INACTIVE";
}

export interface UpdatePropertyInput {
  name?: string;
  description?: string | null;
  propertyType?: PropertyType;
  address?: Partial<PropertyAddressInput>;
  amenities?: string[];
  images?: PropertyImageInput[];
  ownerUserId?: string | null;
}

// Unified shape emitted by PropertyForm. The create/edit pages adapt it to the
// stricter create/update payloads before calling the API.
export interface PropertyFormPayload {
  name: string;
  description?: string | null;
  propertyType: PropertyType;
  address: PropertyAddressInput;
  amenities: string[];
  images: PropertyImageInput[];
  ownerUserId: string | null;
}

export interface ListPropertyParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: PropertyStatus;
  propertyType?: PropertyType;
  listingStatus?: PropertyListingStatus;
  sort?: "createdAt" | "updatedAt" | "name";
  order?: "asc" | "desc";
}

export interface ListPropertiesResponse {
  success: boolean;
  properties: Property[];
  pagination: PaginationMeta;
}

export interface PropertyDetailsResponse {
  success: boolean;
  property: Property;
  summary: PropertySummary;
  access: {
    scope: "WORKSPACE" | "ASSIGNED_PROPERTY";
  };
}

export interface PropertyMutationResponse {
  success: boolean;
  message: string;
  property: Property;
}

export interface PropertySummaryResponse {
  success: boolean;
  propertyId: string;
  summary: PropertySummary;
}
