import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../context/auth-context";
import { useWorkspaces } from "../context/workspace-context";
import { acceptInvitationRequest } from "../services/workspaces";
import { getErrorMessage } from "../utils/getErrorMessage";
import type { WorkspaceType } from "../types/workspace";

function WorkspacesPage() {
  const { user, logout } = useAuth();
  const {
    workspaces,
    isLoading,
    error,
    createWorkspace,
    selectWorkspace,
    refreshWorkspaces,
  } = useWorkspaces();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [type, setType] = useState<WorkspaceType>("INDIVIDUAL");
  const [formError, setFormError] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  const [token, setToken] = useState("");
  const [inviteError, setInviteError] = useState("");
  const [inviteMessage, setInviteMessage] = useState("");
  const [isAccepting, setIsAccepting] = useState(false);

  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");
    setIsCreating(true);

    try {
      const workspace = await createWorkspace({ name, type });
      setName("");
      navigate(`/workspaces/${workspace.id}`);
    } catch (createError) {
      setFormError(getErrorMessage(createError));
    } finally {
      setIsCreating(false);
    }
  };

  const openWorkspace = (workspaceId: string) => {
    selectWorkspace(workspaceId);
    navigate(`/workspaces/${workspaceId}`);
  };

  const handleAccept = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setInviteError("");
    setInviteMessage("");
    setIsAccepting(true);

    try {
      const data = await acceptInvitationRequest({ token });
      setInviteMessage(data.message);
      setToken("");
      await refreshWorkspaces();
    } catch (acceptError) {
      setInviteError(getErrorMessage(acceptError));
    } finally {
      setIsAccepting(false);
    }
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);

    try {
      await logout();
      navigate("/login", { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <div style={{ maxWidth: 720, margin: "3rem auto", fontFamily: "system-ui" }}>
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div>
          <h1 style={{ marginBottom: 0 }}>Your Workspaces</h1>
          <p style={{ marginTop: 4, color: "#555" }}>{user?.email}</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          disabled={isLoggingOut}
          style={{ padding: "0.5rem 1rem" }}
        >
          {isLoggingOut ? "Logging out..." : "Log out"}
        </button>
      </header>

      <section style={{ marginTop: "2rem" }}>
        <h2>Your workspaces</h2>

        {isLoading ? <p>Loading workspaces...</p> : null}
        {error ? <p style={{ color: "crimson" }}>{error}</p> : null}

        {!isLoading && !error && workspaces.length === 0 ? (
          <p>You do not belong to any workspace yet. Create one below.</p>
        ) : null}

        <ul style={{ listStyle: "none", padding: 0 }}>
          {workspaces.map((workspace) => (
            <li
              key={workspace.id}
              style={{
                border: "1px solid #ddd",
                borderRadius: 8,
                padding: "0.75rem 1rem",
                marginBottom: "0.75rem",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <strong>{workspace.name}</strong>
                <div style={{ color: "#666", fontSize: 14 }}>
                  {workspace.type} · {workspace.role}
                </div>
              </div>
              <button
                type="button"
                onClick={() => openWorkspace(workspace.id)}
                style={{ padding: "0.4rem 0.9rem" }}
              >
                Open
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section style={{ marginTop: "2rem" }}>
        <h2>Create a workspace</h2>

        <form onSubmit={handleCreate}>
          <div style={{ marginBottom: "1rem" }}>
            <label htmlFor="workspace-name">Workspace name</label>
            <input
              id="workspace-name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              minLength={2}
              maxLength={80}
              required
              style={{ width: "100%", padding: "0.5rem" }}
            />
          </div>

          <div style={{ marginBottom: "1rem" }}>
            <label htmlFor="workspace-type">Type</label>
            <select
              id="workspace-type"
              value={type}
              onChange={(event) =>
                setType(event.target.value as WorkspaceType)
              }
              style={{ width: "100%", padding: "0.5rem" }}
            >
              <option value="INDIVIDUAL">Individual</option>
              <option value="COMPANY">Company</option>
            </select>
          </div>

          {formError ? <p style={{ color: "crimson" }}>{formError}</p> : null}

          <button
            type="submit"
            disabled={isCreating}
            style={{ padding: "0.5rem 1rem" }}
          >
            {isCreating ? "Creating..." : "Create workspace"}
          </button>
        </form>
      </section>

      <section style={{ marginTop: "2rem" }}>
        <h2>Accept an invitation</h2>

        <form onSubmit={handleAccept}>
          <div style={{ marginBottom: "1rem" }}>
            <label htmlFor="invitation-token">Invitation token</label>
            <input
              id="invitation-token"
              type="text"
              value={token}
              onChange={(event) => setToken(event.target.value)}
              required
              style={{ width: "100%", padding: "0.5rem" }}
            />
          </div>

          {inviteError ? (
            <p style={{ color: "crimson" }}>{inviteError}</p>
          ) : null}
          {inviteMessage ? (
            <p style={{ color: "green" }}>{inviteMessage}</p>
          ) : null}

          <button
            type="submit"
            disabled={isAccepting}
            style={{ padding: "0.5rem 1rem" }}
          >
            {isAccepting ? "Accepting..." : "Accept invitation"}
          </button>
        </form>
      </section>
    </div>
  );
}

export default WorkspacesPage;
