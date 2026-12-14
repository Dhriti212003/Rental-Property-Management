import api from "./api";
import type { EffectivePermissionsResponse } from "../types/authorization";

// Permissions are always computed by the backend for the selected workspace.
// The client never derives or submits permission strings.
export const getMyPermissionsRequest = async (
  workspaceId: string,
): Promise<EffectivePermissionsResponse> => {
  const { data } = await api.get<EffectivePermissionsResponse>(
    "/permissions/me",
    { params: { workspaceId } },
  );
  return data;
};
