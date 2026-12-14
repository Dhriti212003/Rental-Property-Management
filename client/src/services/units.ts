import api from "./api";
import type {
  CreateUnitInput,
  ListUnitParams,
  ListUnitsResponse,
  UnitMutationResponse,
  UnitResponse,
  UnitStatus,
  UpdateUnitInput,
} from "../types/unit";

export const listUnitsRequest = async (
  workspaceId: string,
  propertyId: string,
  params: ListUnitParams = {},
): Promise<ListUnitsResponse> => {
  const { data } = await api.get<ListUnitsResponse>(
    `/workspaces/${workspaceId}/properties/${propertyId}/units`,
    { params },
  );
  return data;
};

export const getUnitRequest = async (
  workspaceId: string,
  propertyId: string,
  unitId: string,
): Promise<UnitResponse> => {
  const { data } = await api.get<UnitResponse>(
    `/workspaces/${workspaceId}/properties/${propertyId}/units/${unitId}`,
  );
  return data;
};

export const createUnitRequest = async (
  workspaceId: string,
  propertyId: string,
  payload: CreateUnitInput,
): Promise<UnitMutationResponse> => {
  const { data } = await api.post<UnitMutationResponse>(
    `/workspaces/${workspaceId}/properties/${propertyId}/units`,
    payload,
  );
  return data;
};

export const updateUnitRequest = async (
  workspaceId: string,
  propertyId: string,
  unitId: string,
  payload: UpdateUnitInput,
): Promise<UnitMutationResponse> => {
  const { data } = await api.patch<UnitMutationResponse>(
    `/workspaces/${workspaceId}/properties/${propertyId}/units/${unitId}`,
    payload,
  );
  return data;
};

export const updateUnitStatusRequest = async (
  workspaceId: string,
  propertyId: string,
  unitId: string,
  status: UnitStatus,
): Promise<UnitMutationResponse> => {
  const { data } = await api.patch<UnitMutationResponse>(
    `/workspaces/${workspaceId}/properties/${propertyId}/units/${unitId}/status`,
    { status },
  );
  return data;
};

export const archiveUnitRequest = async (
  workspaceId: string,
  propertyId: string,
  unitId: string,
): Promise<UnitMutationResponse> => {
  const { data } = await api.delete<UnitMutationResponse>(
    `/workspaces/${workspaceId}/properties/${propertyId}/units/${unitId}`,
  );
  return data;
};
