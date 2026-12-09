import api from "./api";
import type {
  AcceptInvitationResponse,
  CreateInvitationResponse,
  CreateWorkspaceResponse,
  ListInvitationsResponse,
  ListMembersResponse,
  ListWorkspacesResponse,
  MembershipStatus,
  ResendInvitationResponse,
  UpdateMemberResponse,
  WorkspaceDetailsResponse,
  WorkspaceRole,
  WorkspaceType,
} from "../types/workspace";

export const listWorkspacesRequest = async (): Promise<ListWorkspacesResponse> => {
  const { data } = await api.get<ListWorkspacesResponse>("/workspaces");
  return data;
};

export const createWorkspaceRequest = async (payload: {
  name: string;
  type: WorkspaceType;
}): Promise<CreateWorkspaceResponse> => {
  const { data } = await api.post<CreateWorkspaceResponse>(
    "/workspaces",
    payload,
  );
  return data;
};

export const getWorkspaceDetailsRequest = async (
  workspaceId: string,
): Promise<WorkspaceDetailsResponse> => {
  const { data } = await api.get<WorkspaceDetailsResponse>(
    `/workspaces/${workspaceId}`,
  );
  return data;
};

export const listMembersRequest = async (
  workspaceId: string,
): Promise<ListMembersResponse> => {
  const { data } = await api.get<ListMembersResponse>(
    `/workspaces/${workspaceId}/members`,
  );
  return data;
};

export const createInvitationRequest = async (
  workspaceId: string,
  payload: { email: string; role: WorkspaceRole },
): Promise<CreateInvitationResponse> => {
  const { data } = await api.post<CreateInvitationResponse>(
    `/workspaces/${workspaceId}/invitations`,
    payload,
  );
  return data;
};

export const listInvitationsRequest = async (
  workspaceId: string,
): Promise<ListInvitationsResponse> => {
  const { data } = await api.get<ListInvitationsResponse>(
    `/workspaces/${workspaceId}/invitations`,
  );
  return data;
};

export const resendInvitationRequest = async (
  workspaceId: string,
  invitationId: string,
): Promise<ResendInvitationResponse> => {
  const { data } = await api.post<ResendInvitationResponse>(
    `/workspaces/${workspaceId}/invitations/${invitationId}/resend`,
  );
  return data;
};

export const acceptInvitationRequest = async (payload: {
  token: string;
}): Promise<AcceptInvitationResponse> => {
  const { data } = await api.post<AcceptInvitationResponse>(
    "/invitations/accept",
    payload,
  );
  return data;
};

export const updateMemberStatusRequest = async (
  workspaceId: string,
  memberId: string,
  status: Extract<MembershipStatus, "ACTIVE" | "SUSPENDED">,
): Promise<UpdateMemberResponse> => {
  const { data } = await api.patch<UpdateMemberResponse>(
    `/workspaces/${workspaceId}/members/${memberId}`,
    { status },
  );
  return data;
};
