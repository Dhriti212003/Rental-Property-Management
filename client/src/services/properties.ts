import api from "./api";
import type {
  CreatePropertyInput,
  ListPropertiesResponse,
  ListPropertyParams,
  PropertyDetailsResponse,
  PropertyListingStatus,
  PropertyMutationResponse,
  PropertyStatus,
  PropertySummaryResponse,
  UpdatePropertyInput,
} from "../types/property";

export const listPropertiesRequest = async (
  workspaceId: string,
  params: ListPropertyParams = {},
): Promise<ListPropertiesResponse> => {
  const { data } = await api.get<ListPropertiesResponse>(
    `/workspaces/${workspaceId}/properties`,
    { params },
  );
  return data;
};

export const getPropertyRequest = async (
  workspaceId: string,
  propertyId: string,
): Promise<PropertyDetailsResponse> => {
  const { data } = await api.get<PropertyDetailsResponse>(
    `/workspaces/${workspaceId}/properties/${propertyId}`,
  );
  return data;
};

export const createPropertyRequest = async (
  workspaceId: string,
  payload: CreatePropertyInput,
): Promise<PropertyMutationResponse> => {
  const { data } = await api.post<PropertyMutationResponse>(
    `/workspaces/${workspaceId}/properties`,
    payload,
  );
  return data;
};

export const updatePropertyRequest = async (
  workspaceId: string,
  propertyId: string,
  payload: UpdatePropertyInput,
): Promise<PropertyMutationResponse> => {
  const { data } = await api.patch<PropertyMutationResponse>(
    `/workspaces/${workspaceId}/properties/${propertyId}`,
    payload,
  );
  return data;
};

export const updatePropertyStatusRequest = async (
  workspaceId: string,
  propertyId: string,
  status: PropertyStatus,
): Promise<PropertyMutationResponse> => {
  const { data } = await api.patch<PropertyMutationResponse>(
    `/workspaces/${workspaceId}/properties/${propertyId}/status`,
    { status },
  );
  return data;
};

export const updatePropertyListingStatusRequest = async (
  workspaceId: string,
  propertyId: string,
  listingStatus: PropertyListingStatus,
): Promise<PropertyMutationResponse> => {
  const { data } = await api.patch<PropertyMutationResponse>(
    `/workspaces/${workspaceId}/properties/${propertyId}/listing-status`,
    { listingStatus },
  );
  return data;
};

export const getPropertySummaryRequest = async (
  workspaceId: string,
  propertyId: string,
): Promise<PropertySummaryResponse> => {
  const { data } = await api.get<PropertySummaryResponse>(
    `/workspaces/${workspaceId}/properties/${propertyId}/summary`,
  );
  return data;
};
