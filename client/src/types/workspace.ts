export type WorkspaceType = "INDIVIDUAL" | "COMPANY";

export type WorkspaceRole =
  | "OWNER"
  | "ADMIN"
  | "MANAGER"
  | "STAFF"
  | "VIEWER";

export type MembershipStatus = "ACTIVE" | "INVITED" | "SUSPENDED";

export type WorkspaceStatus = "ACTIVE" | "SUSPENDED";

export interface WorkspaceSummary {
  id: string;
  name: string;
  type: WorkspaceType;
  role: WorkspaceRole;
}

export interface WorkspaceDetails {
  id: string;
  name: string;
  type: WorkspaceType;
  status: WorkspaceStatus;
  role: WorkspaceRole;
  memberCount: number;
  createdAt: string;
}

export interface WorkspaceMemberItem {
  id: string;
  user: {
    id: string;
    name: string;
    email: string;
    accountStatus: string;
  };
  role: WorkspaceRole;
  status: MembershipStatus;
  joinedAt: string | null;
}

export interface ListWorkspacesResponse {
  success: boolean;
  workspaces: WorkspaceSummary[];
}

export interface CreateWorkspaceResponse {
  success: boolean;
  message: string;
  workspace: WorkspaceSummary & {
    status: WorkspaceStatus;
    createdAt: string;
  };
  membership: {
    role: WorkspaceRole;
    status: MembershipStatus;
  };
}

export interface WorkspaceDetailsResponse {
  success: boolean;
  workspace: WorkspaceDetails;
}

export interface ListMembersResponse {
  success: boolean;
  members: WorkspaceMemberItem[];
}

export interface CreateInvitationResponse {
  success: boolean;
  emailSent: boolean;
  message: string;
  warning?: string;
  invitation: InvitationItem;
  invitationToken?: string;
}

export type InvitationStatus = "PENDING" | "ACCEPTED" | "REVOKED";

export interface InvitationItem {
  id: string;
  email: string;
  role: WorkspaceRole;
  status: InvitationStatus;
  expiresAt: string;
  createdAt?: string;
}

export interface ResendInvitationResponse {
  success: boolean;
  emailSent: boolean;
  message: string;
  warning?: string;
  invitation: InvitationItem;
  invitationToken?: string;
}

export interface ListInvitationsResponse {
  success: boolean;
  invitations: InvitationItem[];
}

export interface AcceptInvitationResponse {
  success: boolean;
  message: string;
  workspace: {
    id: string;
    name: string;
    type: WorkspaceType;
  };
  membership: {
    role: WorkspaceRole;
    status: MembershipStatus;
  };
}

export interface UpdateMemberResponse {
  success: boolean;
  message: string;
  member: {
    id: string;
    role: WorkspaceRole;
    status: MembershipStatus;
    joinedAt: string | null;
  };
}
