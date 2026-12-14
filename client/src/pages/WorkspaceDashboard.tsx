import {
  ArrowRight,
  Building2,
  CalendarDays,
  Clock3,
  MailPlus,
  Send,
  ShieldCheck,
  UserCog,
  UsersRound,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";

import { usePermissions } from "../context/permission-context";
import {
  createInvitationRequest,
  getWorkspaceDetailsRequest,
  listInvitationsRequest,
  listMembersRequest,
  resendInvitationRequest,
  updateMemberStatusRequest,
} from "../services/workspaces";
import { getErrorMessage } from "../utils/getErrorMessage";
import {
  formatDate,
  formatDateTime,
  formatRole,
  formatWorkspaceType,
} from "../utils/format";
import { Can } from "../components/Can";
import { Alert } from "../components/ui/Alert";
import { Avatar } from "../components/ui/Avatar";
import { Badge, type BadgeTone } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { getButtonClassName } from "../components/ui/buttonStyles";
import {
  Card,
  CardBody,
  CardHeader,
} from "../components/ui/Card";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { EmptyState } from "../components/ui/EmptyState";
import { Field } from "../components/ui/Field";
import { Input, Select } from "../components/ui/inputs";
import { LoadingState } from "../components/ui/LoadingState";
import { PageHeader } from "../components/ui/PageHeader";
import { useToast } from "../components/ui/toast-context";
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

type DashboardTab = "overview" | "members" | "invitations";

const fetchWorkspaceData = async (
  workspaceId: string,
  canManageMembers: boolean,
) => {
  const details = await getWorkspaceDetailsRequest(workspaceId);

  const [memberList, invitationList] = await Promise.all([
    listMembersRequest(workspaceId),
    canManageMembers
      ? listInvitationsRequest(workspaceId)
      : Promise.resolve({ success: true, invitations: [] as InvitationItem[] }),
  ]);

  return {
    workspace: details.workspace,
    members: memberList.members,
    invitations: invitationList.invitations,
  };
};

const membershipTone = (status: MembershipStatus): BadgeTone => {
  if (status === "ACTIVE") {
    return "success";
  }

  if (status === "INVITED") {
    return "info";
  }

  return "warning";
};

function WorkspaceDashboardPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const { hasPermission } = usePermissions();
  const canManageMembers = hasPermission("workspace:manage_members");
  const canReadProperties = hasPermission("property:read");
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [workspace, setWorkspace] = useState<WorkspaceDetails | null>(null);
  const [members, setMembers] = useState<WorkspaceMemberItem[]>([]);
  const [invitations, setInvitations] = useState<InvitationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<WorkspaceRole>("VIEWER");
  const [inviteError, setInviteError] = useState("");
  const [inviteMessage, setInviteMessage] = useState("");
  const [inviteWarning, setInviteWarning] = useState("");
  const [isInviting, setIsInviting] = useState(false);
  const [resendingId, setResendingId] = useState("");
  const [memberToToggle, setMemberToToggle] =
    useState<WorkspaceMemberItem | null>(null);
  const [isUpdatingMember, setIsUpdatingMember] = useState(false);

  const requestId = useRef(0);

  const load = useCallback(async () => {
    if (!workspaceId) {
      return;
    }

    const currentRequest = requestId.current + 1;
    requestId.current = currentRequest;
    setIsLoading(true);
    setError("");

    try {
      const data = await fetchWorkspaceData(workspaceId, canManageMembers);

      if (currentRequest !== requestId.current) {
        return;
      }

      setWorkspace(data.workspace);
      setMembers(data.members);
      setInvitations(data.invitations);
    } catch (loadError) {
      if (currentRequest === requestId.current) {
        setError(getErrorMessage(loadError));
      }
    } finally {
      if (currentRequest === requestId.current) {
        setIsLoading(false);
      }
    }
  }, [workspaceId, canManageMembers]);

  useEffect(() => {
    let isActive = true;

    const run = async () => {
      await Promise.resolve();

      if (isActive) {
        await load();
      }
    };

    void run();

    return () => {
      isActive = false;
      requestId.current += 1;
    };
  }, [load]);

  const requestedTab = searchParams.get("tab");
  const tab: DashboardTab =
    requestedTab === "members"
      ? "members"
      : requestedTab === "invitations" && canManageMembers
        ? "invitations"
        : "overview";

  const setTab = (nextTab: DashboardTab) => {
    setSearchParams(
      nextTab === "overview" ? {} : { tab: nextTab },
      { replace: true },
    );
  };

  const handleInvite = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!workspaceId) {
      return;
    }

    setInviteError("");
    setInviteMessage("");
    setInviteWarning("");
    setIsInviting(true);

    try {
      const data = await createInvitationRequest(workspaceId, {
        email: inviteEmail,
        role: inviteRole,
      });
      setInviteMessage(data.message);
      setInviteWarning(data.emailSent ? "" : (data.warning ?? ""));
      setInviteEmail("");
      showToast(data.message, "success");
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

    setActionError("");
    setInviteError("");
    setInviteMessage("");
    setInviteWarning("");
    setResendingId(invitation.id);

    try {
      const data = await resendInvitationRequest(workspaceId, invitation.id);
      setInviteMessage(data.message);
      setInviteWarning(data.emailSent ? "" : (data.warning ?? ""));
      showToast(data.message, "success");
      await load();
    } catch (resendError) {
      setInviteError(getErrorMessage(resendError));
    } finally {
      setResendingId("");
    }
  };

  const requestMemberToggle = (member: WorkspaceMemberItem) => {
    setActionError("");
    setMemberToToggle(member);
  };

  const confirmMemberToggle = async () => {
    if (!workspaceId || !memberToToggle) {
      return;
    }

    const nextStatus: Extract<MembershipStatus, "ACTIVE" | "SUSPENDED"> =
      memberToToggle.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";

    setIsUpdatingMember(true);
    setActionError("");

    try {
      await updateMemberStatusRequest(workspaceId, memberToToggle.id, nextStatus);
      const label = nextStatus === "ACTIVE" ? "activated" : "suspended";
      showToast(`${memberToToggle.user.name} ${label}.`, "success");
      setMemberToToggle(null);
      await load();
    } catch (updateError) {
      setActionError(getErrorMessage(updateError));
    } finally {
      setIsUpdatingMember(false);
    }
  };

  if (isLoading) {
    return <LoadingState label="Loading workspace..." />;
  }

  if (error) {
    return (
      <div>
        <PageHeader
          title="Workspace unavailable"
          description="The workspace details could not be loaded."
          breadcrumbs={[
            { label: "Workspaces", to: "/workspaces" },
            { label: "Workspace" },
          ]}
        />
        <Alert tone="danger" title="Could not load this workspace">
          {error}
        </Alert>
        <p className="u-mt-4">
          <Link to="/workspaces">Back to workspaces</Link>
        </p>
      </div>
    );
  }

  if (!workspace) {
    return null;
  }

  const roleLabel = workspace.role ? formatRole(workspace.role) : "Member";
  const statusTone: BadgeTone =
    workspace.status === "ACTIVE" ? "success" : "warning";

  return (
    <div>
      <PageHeader
        eyebrow="Workspace overview"
        title={workspace.name}
        titleMeta={
          <>
            <Badge tone="brand">{roleLabel}</Badge>
            <Badge tone={statusTone}>{formatRole(workspace.status)}</Badge>
          </>
        }
        description={`${formatWorkspaceType(workspace.type)} workspace · ${workspace.memberCount} active member${workspace.memberCount === 1 ? "" : "s"}`}
        breadcrumbs={[
          { label: "Workspaces", to: "/workspaces" },
          { label: workspace.name },
        ]}
        actions={
          canReadProperties ? (
            <Link
              to={`/workspaces/${workspace.id}/properties`}
              className={getButtonClassName()}
            >
              <Building2 size={16} aria-hidden="true" />
              Manage properties
            </Link>
          ) : null
        }
      />

      <div className="dashboard-toolbar">
        <div className="ui-tabs" role="tablist" aria-label="Workspace sections">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "overview"}
            className={[
              "ui-tab",
              tab === "overview" ? "ui-tab--active" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            onClick={() => setTab("overview")}
          >
            Overview
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "members"}
            className={[
              "ui-tab",
              tab === "members" ? "ui-tab--active" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            onClick={() => setTab("members")}
          >
            Members ({members.length})
          </button>
          {canManageMembers ? (
            <button
              type="button"
              role="tab"
              aria-selected={tab === "invitations"}
              className={[
                "ui-tab",
                tab === "invitations" ? "ui-tab--active" : "",
              ]
                .filter(Boolean)
                .join(" ")}
              onClick={() => setTab("invitations")}
            >
              Invitations ({invitations.length})
            </button>
          ) : null}
        </div>
        <div className="dashboard-toolbar__meta">
          <CalendarDays size={14} aria-hidden="true" />
          Created {formatDate(workspace.createdAt)}
          <span aria-hidden="true">·</span>
          <ShieldCheck size={14} aria-hidden="true" />
          Server-enforced permissions
        </div>
      </div>

      {actionError ? (
        <div className="u-mb-4">
          <Alert tone="danger">{actionError}</Alert>
        </div>
      ) : null}

      {tab === "overview" ? (
        <div className="dashboard-overview">
          <div className="ui-stat-grid">
            <div className="ui-stat-card">
              <div className="ui-stat-card__label">
                <UsersRound size={14} aria-hidden="true" />
                Active members
              </div>
              <p className="ui-stat-card__value">{workspace.memberCount}</p>
              <p className="ui-stat-card__meta">People with workspace access</p>
            </div>
            <div className="ui-stat-card">
              <div className="ui-stat-card__label">
                <ShieldCheck size={14} aria-hidden="true" />
                Your role
              </div>
              <p className="ui-stat-card__value">{roleLabel}</p>
              <p className="ui-stat-card__meta">
                {formatWorkspaceType(workspace.type)} workspace
              </p>
            </div>
            <div className="ui-stat-card">
              <div className="ui-stat-card__label">
                <Clock3 size={14} aria-hidden="true" />
                Workspace status
              </div>
              <p className="ui-stat-card__value">
                {formatRole(workspace.status)}
              </p>
              <p className="ui-stat-card__meta">Lifecycle state</p>
            </div>
            <div className="ui-stat-card">
              <div className="ui-stat-card__label">
                <CalendarDays size={14} aria-hidden="true" />
                Created
              </div>
              <p className="ui-stat-card__value">
                {formatDate(workspace.createdAt)}
              </p>
              <p className="ui-stat-card__meta">Workspace creation date</p>
            </div>
          </div>

          <div className="dashboard-overview__grid">
            <Card>
              <CardHeader
                title="Workspace details"
                description="Core information about this portfolio."
              />
              <CardBody>
                <dl className="info-list">
                  <div className="info-list__row">
                    <dt>Workspace name</dt>
                    <dd>{workspace.name}</dd>
                  </div>
                  <div className="info-list__row">
                    <dt>Type</dt>
                    <dd>{formatWorkspaceType(workspace.type)}</dd>
                  </div>
                  <div className="info-list__row">
                    <dt>Status</dt>
                    <dd>
                      <Badge tone={statusTone}>{formatRole(workspace.status)}</Badge>
                    </dd>
                  </div>
                  <div className="info-list__row">
                    <dt>Your role</dt>
                    <dd>{roleLabel}</dd>
                  </div>
                  <div className="info-list__row">
                    <dt>Member count</dt>
                    <dd>
                      {workspace.memberCount} active member
                      {workspace.memberCount === 1 ? "" : "s"}
                    </dd>
                  </div>
                  <div className="info-list__row">
                    <dt>Created</dt>
                    <dd>{formatDateTime(workspace.createdAt)}</dd>
                  </div>
                </dl>
              </CardBody>
            </Card>

            <div className="detail-stack">
              <Card>
                <CardHeader
                  title="Quick actions"
                  description="Jump into the work that matters."
                />
                <CardBody>
                  <div className="quick-action-list">
                    {canReadProperties ? (
                      <Link
                        to={`/workspaces/${workspace.id}/properties`}
                        className="quick-action"
                      >
                        <span className="quick-action__icon">
                          <Building2 size={17} aria-hidden="true" />
                        </span>
                        <span className="quick-action__copy">
                          <span className="quick-action__title">
                            Properties & units
                          </span>
                          <span className="quick-action__description">
                            Manage inventory, listings, and unit status
                          </span>
                        </span>
                        <ArrowRight
                          className="quick-action__arrow"
                          size={16}
                          aria-hidden="true"
                        />
                      </Link>
                    ) : null}
                    <button
                      type="button"
                      className="quick-action"
                      onClick={() => setTab("members")}
                    >
                      <span className="quick-action__icon">
                        <UsersRound size={17} aria-hidden="true" />
                      </span>
                      <span className="quick-action__copy">
                        <span className="quick-action__title">Team members</span>
                        <span className="quick-action__description">
                          Review roles and membership status
                        </span>
                      </span>
                      <ArrowRight
                        className="quick-action__arrow"
                        size={16}
                        aria-hidden="true"
                      />
                    </button>
                    {canManageMembers ? (
                      <button
                        type="button"
                        className="quick-action"
                        onClick={() => setTab("invitations")}
                      >
                        <span className="quick-action__icon">
                          <MailPlus size={17} aria-hidden="true" />
                        </span>
                        <span className="quick-action__copy">
                          <span className="quick-action__title">
                            Invite teammates
                          </span>
                          <span className="quick-action__description">
                            Send secure, role-scoped invitations
                          </span>
                        </span>
                        <ArrowRight
                          className="quick-action__arrow"
                          size={16}
                          aria-hidden="true"
                        />
                      </button>
                    ) : null}
                  </div>
                </CardBody>
              </Card>

              <div className="dashboard-role-card">
                <span className="dashboard-role-card__icon">
                  <UserCog size={18} aria-hidden="true" />
                </span>
                <div>
                  <p className="dashboard-role-card__title">
                    Your access level
                  </p>
                  <p className="dashboard-role-card__text">
                    You are signed in as {roleLabel}. Menu items and actions are
                    shown only when your role permits them, and every request is
                    re-checked by the server.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {tab === "members" ? (
        <Card>
          <CardHeader
            title="Members"
            description="People with access to this workspace and their current status."
          />
          <CardBody tight>
            {members.length === 0 ? (
              <EmptyState
                icon={UsersRound}
                title="No members found"
                description="Invite a teammate to start collaborating."
              />
            ) : (
              <div className="ui-table-wrapper">
                <table className="ui-table">
                  <thead>
                    <tr>
                      <th>Member</th>
                      <th>Role</th>
                      <th>Status</th>
                      <th>Joined</th>
                      <Can permission="workspace:manage_members">
                        <th>Actions</th>
                      </Can>
                    </tr>
                  </thead>
                  <tbody>
                    {members.map((member) => (
                      <tr key={member.id}>
                        <td>
                          <div className="member-cell">
                            <Avatar name={member.user.name} size="sm" />
                            <div className="member-cell__copy">
                              <span className="member-cell__name">
                                {member.user.name}
                              </span>
                              <span className="member-cell__email">
                                {member.user.email}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <Badge tone="neutral">{formatRole(member.role)}</Badge>
                        </td>
                        <td>
                          <Badge tone={membershipTone(member.status)}>
                            {formatRole(member.status)}
                          </Badge>
                        </td>
                        <td>{formatDate(member.joinedAt)}</td>
                        <Can permission="workspace:manage_members">
                          <td>
                            {member.role === "OWNER" ? (
                              <span className="text-muted">—</span>
                            ) : (
                              <Button
                                type="button"
                                size="sm"
                                variant={
                                  member.status === "ACTIVE"
                                    ? "outline"
                                    : "soft"
                                }
                                onClick={() => requestMemberToggle(member)}
                              >
                                {member.status === "ACTIVE"
                                  ? "Suspend"
                                  : "Activate"}
                              </Button>
                            )}
                          </td>
                        </Can>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardBody>
        </Card>
      ) : null}

      {tab === "invitations" && canManageMembers ? (
        <div className="invitation-grid">
          <Card>
            <CardHeader
              title="Invite a member"
              description="Send a role-scoped invitation to a teammate's email."
            />
            <CardBody>
              <form className="ui-stack" onSubmit={handleInvite}>
                <Field htmlFor="invite-email" label="Email address" required>
                  <Input
                    id="invite-email"
                    type="email"
                    value={inviteEmail}
                    onChange={(event) => setInviteEmail(event.target.value)}
                    placeholder="teammate@example.com"
                    required
                  />
                </Field>

                <Field
                  htmlFor="invite-role"
                  label="Role"
                  hint="Choose the smallest role that still lets them do their work."
                >
                  <Select
                    id="invite-role"
                    value={inviteRole}
                    onChange={(event) =>
                      setInviteRole(event.target.value as WorkspaceRole)
                    }
                  >
                    {INVITABLE_ROLES.map((role) => (
                      <option key={role} value={role}>
                        {formatRole(role)}
                      </option>
                    ))}
                  </Select>
                </Field>

                {inviteError ? <Alert tone="danger">{inviteError}</Alert> : null}
                {inviteMessage ? (
                  <Alert tone="success">{inviteMessage}</Alert>
                ) : null}
                {inviteWarning ? (
                  <Alert tone="warning" title="Email not sent">
                    {inviteWarning}
                  </Alert>
                ) : null}

                <Button
                  type="submit"
                  block
                  isLoading={isInviting}
                  loadingLabel="Sending..."
                  icon={<Send size={16} aria-hidden="true" />}
                >
                  Send invitation
                </Button>
              </form>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Pending invitations"
              description="Resend an invitation if it expired or never arrived."
              actions={
                <Badge tone="neutral">
                  {invitations.length} pending
                </Badge>
              }
            />
            <CardBody>
              {invitations.length === 0 ? (
                <EmptyState
                  icon={MailPlus}
                  title="No pending invitations"
                  description="New invitations will appear here until they are accepted."
                />
              ) : (
                <div className="invitation-list">
                  {invitations.map((invitation) => (
                    <div className="invitation-item" key={invitation.id}>
                      <span className="invitation-item__icon">
                        <MailPlus size={16} aria-hidden="true" />
                      </span>
                      <div className="invitation-item__copy">
                        <span className="invitation-item__email">
                          {invitation.email}
                        </span>
                        <span className="invitation-item__meta">
                          <Badge tone="neutral">
                            {formatRole(invitation.role)}
                          </Badge>
                          <span>
                            Expires {formatDateTime(invitation.expiresAt)}
                          </span>
                        </span>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => handleResend(invitation)}
                        isLoading={resendingId === invitation.id}
                        loadingLabel="Sending..."
                      >
                        Resend
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      ) : null}

      <ConfirmDialog
        isOpen={Boolean(memberToToggle)}
        title={
          memberToToggle?.status === "ACTIVE"
            ? "Suspend this member?"
            : "Activate this member?"
        }
        description={
          memberToToggle
            ? memberToToggle.status === "ACTIVE"
              ? `${memberToToggle.user.name} will lose access to this workspace until reactivated.`
              : `${memberToToggle.user.name} will regain access to this workspace.`
            : ""
        }
        confirmLabel={
          memberToToggle?.status === "ACTIVE" ? "Suspend member" : "Activate member"
        }
        isConfirming={isUpdatingMember}
        tone={memberToToggle?.status === "ACTIVE" ? "danger" : "primary"}
        onConfirm={confirmMemberToggle}
        onCancel={() => setMemberToToggle(null)}
      />
    </div>
  );
}

export default WorkspaceDashboardPage;
