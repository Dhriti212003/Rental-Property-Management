import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";

import {
  createInvitationRequest,
  getWorkspaceDetailsRequest,
  listInvitationsRequest,
  listMembersRequest,
  resendInvitationRequest,
  updateMemberStatusRequest,
} from "../services/workspaces";
import { getErrorMessage } from "../utils/getErrorMessage";
import { Can } from "../components/Can";
import type {
  InvitationItem,
  MembershipStatus,
  WorkspaceDetails,
  WorkspaceMemberItem,
  WorkspaceRole,
} from "../types/workspace";

const INVITABLE_ROLES: WorkspaceRole[] = [
  "ADMIN",
  "MANAGER",
  "STAFF",
  "VIEWER",
];

const fetchWorkspaceData = async (workspaceId: string) => {
  const details = await getWorkspaceDetailsRequest(workspaceId);
  const canManage =
    details.workspace.role === "OWNER" || details.workspace.role === "ADMIN";

  const [memberList, invitationList] = await Promise.all([
    listMembersRequest(workspaceId),
    canManage
      ? listInvitationsRequest(workspaceId)
      : Promise.resolve({ success: true, invitations: [] as InvitationItem[] }),
  ]);

  return {
    workspace: details.workspace,
    members: memberList.members,
    invitations: invitationList.invitations,
  };
};

function WorkspaceDashboardPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();

  const [workspace, setWorkspace] = useState<WorkspaceDetails | null>(null);
  const [members, setMembers] = useState<WorkspaceMemberItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<WorkspaceRole>("VIEWER");
  const [inviteError, setInviteError] = useState("");
  const [inviteMessage, setInviteMessage] = useState("");
  const [inviteWarning, setInviteWarning] = useState("");
  const [inviteToken, setInviteToken] = useState("");
  const [isInviting, setIsInviting] = useState(false);
  const [invitations, setInvitations] = useState<InvitationItem[]>([]);
  const [resendingId, setResendingId] = useState("");

  const load = useCallback(async () => {
    if (!workspaceId) {
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const data = await fetchWorkspaceData(workspaceId);
      setWorkspace(data.workspace);
      setMembers(data.members);
      setInvitations(data.invitations);
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setIsLoading(false);
    }
  }, [workspaceId]);

  useEffect(() => {
    if (!workspaceId) {
      return;
    }

    let isActive = true;

    const run = async () => {
      await Promise.resolve();

      if (!isActive) {
        return;
      }

      setIsLoading(true);
      setError("");

      try {
        const data = await fetchWorkspaceData(workspaceId);

        if (!isActive) {
          return;
        }

        setWorkspace(data.workspace);
        setMembers(data.members);
        setInvitations(data.invitations);
      } catch (loadError) {
        if (isActive) {
          setError(getErrorMessage(loadError));
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };

    void run();

    return () => {
      isActive = false;
    };
  }, [workspaceId]);

  const handleInvite = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!workspaceId) {
      return;
    }

    setInviteError("");
    setInviteMessage("");
    setInviteWarning("");
    setInviteToken("");
    setIsInviting(true);

    try {
      const data = await createInvitationRequest(workspaceId, {
        email: inviteEmail,
        role: inviteRole,
      });
      setInviteMessage(data.message);
      setInviteWarning(data.emailSent ? "" : (data.warning ?? ""));
      setInviteToken(data.invitationToken ?? "");
      setInviteEmail("");
      await load();
    } catch (inviteRequestError) {
      setInviteError(getErrorMessage(inviteRequestError));
    } finally {
      setIsInviting(false);
    }
  };

  const handleResend = async (invitation: InvitationItem) => {
    if (!workspaceId) {
      return;
    }

    setInviteError("");
    setInviteMessage("");
    setInviteWarning("");
    setInviteToken("");
    setResendingId(invitation.id);

    try {
      const data = await resendInvitationRequest(workspaceId, invitation.id);
      setInviteMessage(data.message);
      setInviteWarning(data.emailSent ? "" : (data.warning ?? ""));
      setInviteToken(data.invitationToken ?? "");
      await load();
    } catch (resendError) {
      setInviteError(getErrorMessage(resendError));
    } finally {
      setResendingId("");
    }
  };

  const toggleMemberStatus = async (member: WorkspaceMemberItem) => {
    if (!workspaceId) {
      return;
    }

    const nextStatus: Extract<MembershipStatus, "ACTIVE" | "SUSPENDED"> =
      member.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";

    try {
      await updateMemberStatusRequest(workspaceId, member.id, nextStatus);
      await load();
    } catch (updateError) {
      setError(getErrorMessage(updateError));
    }
  };

  if (isLoading) {
    return <p style={{ padding: "2rem", fontFamily: "system-ui" }}>Loading...</p>;
  }

  if (error) {
    return (
      <div style={{ padding: "2rem", fontFamily: "system-ui" }}>
        <p style={{ color: "crimson" }}>{error}</p>
        <Link to="/workspaces">Back to workspaces</Link>
      </div>
    );
  }

  if (!workspace) {
    return null;
  }

  return (
    <div style={{ maxWidth: 760, margin: "3rem auto", fontFamily: "system-ui" }}>
      <Link to="/workspaces">← Back to workspaces</Link>

      <h1>{workspace.name}</h1>

      <p>
        <Link to={`/workspaces/${workspaceId}/properties`}>
          Manage properties and units
        </Link>
      </p>

      <ul style={{ listStyle: "none", padding: 0, lineHeight: 1.8 }}>
        <li>
          <strong>Type:</strong> {workspace.type}
        </li>
        <li>
          <strong>Status:</strong> {workspace.status}
        </li>
        <li>
          <strong>Your role:</strong> {workspace.role}
        </li>
        <li>
          <strong>Active members:</strong> {workspace.memberCount}
        </li>
        <li>
          <strong>Created:</strong>{" "}
          {new Date(workspace.createdAt).toLocaleDateString()}
        </li>
      </ul>

      <section style={{ marginTop: "2rem" }}>
        <h2>Members</h2>

        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ textAlign: "left", borderBottom: "1px solid #ccc" }}>
              <th style={{ padding: "0.5rem" }}>Name</th>
              <th style={{ padding: "0.5rem" }}>Email</th>
              <th style={{ padding: "0.5rem" }}>Role</th>
              <th style={{ padding: "0.5rem" }}>Status</th>
              <Can permission="workspace:manage_members">
                <th style={{ padding: "0.5rem" }}>Actions</th>
              </Can>
            </tr>
          </thead>
          <tbody>
            {members.map((member) => (
              <tr key={member.id} style={{ borderBottom: "1px solid #eee" }}>
                <td style={{ padding: "0.5rem" }}>{member.user.name}</td>
                <td style={{ padding: "0.5rem" }}>{member.user.email}</td>
                <td style={{ padding: "0.5rem" }}>{member.role}</td>
                <td style={{ padding: "0.5rem" }}>{member.status}</td>
                <Can permission="workspace:manage_members">
                  <td style={{ padding: "0.5rem" }}>
                    {member.role === "OWNER" ? (
                      <span style={{ color: "#999" }}>—</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => toggleMemberStatus(member)}
                      >
                        {member.status === "ACTIVE" ? "Suspend" : "Activate"}
                      </button>
                    )}
                  </td>
                </Can>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <Can permission="workspace:manage_members">
        <section style={{ marginTop: "2rem" }}>
          <h2>Pending invitations</h2>

          {invitations.length === 0 ? (
            <p style={{ color: "#666" }}>No pending invitations.</p>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ textAlign: "left", borderBottom: "1px solid #ccc" }}>
                  <th style={{ padding: "0.5rem" }}>Email</th>
                  <th style={{ padding: "0.5rem" }}>Role</th>
                  <th style={{ padding: "0.5rem" }}>Expires</th>
                  <th style={{ padding: "0.5rem" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {invitations.map((invitation) => (
                  <tr
                    key={invitation.id}
                    style={{ borderBottom: "1px solid #eee" }}
                  >
                    <td style={{ padding: "0.5rem" }}>{invitation.email}</td>
                    <td style={{ padding: "0.5rem" }}>{invitation.role}</td>
                    <td style={{ padding: "0.5rem" }}>
                      {new Date(invitation.expiresAt).toLocaleString()}
                    </td>
                    <td style={{ padding: "0.5rem" }}>
                      <button
                        type="button"
                        onClick={() => handleResend(invitation)}
                        disabled={resendingId === invitation.id}
                      >
                        {resendingId === invitation.id
                          ? "Sending..."
                          : "Resend"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </Can>

      <Can permission="workspace:manage_members">
        <section style={{ marginTop: "2rem" }}>
          <h2>Invite a member</h2>

          <form onSubmit={handleInvite}>
            <div style={{ marginBottom: "1rem" }}>
              <label htmlFor="invite-email">Email</label>
              <input
                id="invite-email"
                type="email"
                value={inviteEmail}
                onChange={(event) => setInviteEmail(event.target.value)}
                required
                style={{ width: "100%", padding: "0.5rem" }}
              />
            </div>

            <div style={{ marginBottom: "1rem" }}>
              <label htmlFor="invite-role">Role</label>
              <select
                id="invite-role"
                value={inviteRole}
                onChange={(event) =>
                  setInviteRole(event.target.value as WorkspaceRole)
                }
                style={{ width: "100%", padding: "0.5rem" }}
              >
                {INVITABLE_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </div>

            {inviteError ? (
              <p style={{ color: "crimson" }}>{inviteError}</p>
            ) : null}
            {inviteMessage ? (
              <p style={{ color: "green" }}>{inviteMessage}</p>
            ) : null}
            {inviteWarning ? (
              <p style={{ color: "#b45309" }}>{inviteWarning}</p>
            ) : null}
            {inviteToken ? (
              <p>
                Development invitation token: <code>{inviteToken}</code>
                <br />
                <a href={`/accept-invitation?token=${inviteToken}`}>
                  Open invitation link
                </a>
              </p>
            ) : null}

            <button
              type="submit"
              disabled={isInviting}
              style={{ padding: "0.5rem 1rem" }}
            >
              {isInviting ? "Sending..." : "Send invitation"}
            </button>
          </form>
        </section>
      </Can>
    </div>
  );
}

export default WorkspaceDashboardPage;
