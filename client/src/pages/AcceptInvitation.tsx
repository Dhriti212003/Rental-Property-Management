import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { useAuth } from "../context/auth-context";
import { useWorkspaces } from "../context/workspace-context";
import { acceptInvitationRequest } from "../services/workspaces";
import { getErrorMessage } from "../utils/getErrorMessage";

const Shell = ({ children }: { children: ReactNode }) => (
  <div style={{ maxWidth: 520, margin: "4rem auto", fontFamily: "system-ui" }}>
    {children}
  </div>
);

const buttonStyle = {
  display: "inline-block",
  padding: "0.5rem 1rem",
  borderRadius: 6,
  textDecoration: "none",
};

function AcceptInvitationPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const { user, isLoading, logout } = useAuth();
  const { refreshWorkspaces } = useWorkspaces();

  const [state, setState] = useState<
    "idle" | "accepting" | "success" | "error"
  >("idle");
  const [message, setMessage] = useState("");
  const [workspaceName, setWorkspaceName] = useState("");
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const attempted = useRef(false);
  const refreshRef = useRef(refreshWorkspaces);

  useEffect(() => {
    refreshRef.current = refreshWorkspaces;
  }, [refreshWorkspaces]);

  useEffect(() => {
    if (!token || isLoading || !user || attempted.current) {
      return;
    }

    attempted.current = true;

    const run = async () => {
      setState("accepting");

      try {
        const data = await acceptInvitationRequest({ token });
        setState("success");
        setMessage(data.message);
        setWorkspaceName(data.workspace.name);
        void refreshRef.current().catch(() => {});
      } catch (error) {
        setState("error");
        setMessage(getErrorMessage(error));
      }
    };

    void run();
  }, [token, isLoading, user]);

  const handleSwitchAccount = async () => {
    setIsLoggingOut(true);

    try {
      await logout();
      attempted.current = false;
      setState("idle");
      setMessage("");
      setWorkspaceName("");
    } finally {
      setIsLoggingOut(false);
    }
  };

  if (!token) {
    return (
      <Shell>
        <h1>Invalid invitation link</h1>
        <p>
          This link is missing its invitation token. Please use the link from
          your invitation email.
        </p>
        <Link to="/login">Go to login</Link>
      </Shell>
    );
  }

  if (isLoading) {
    return (
      <Shell>
        <p>Loading...</p>
      </Shell>
    );
  }

  if (!user) {
    const redirect = `/accept-invitation?token=${encodeURIComponent(token)}`;
    const loginTo = `/login?redirect=${encodeURIComponent(redirect)}`;
    const registerTo = `/register?redirect=${encodeURIComponent(redirect)}`;

    return (
      <Shell>
        <h1>You've been invited</h1>
        <p>
          You have been invited to collaborate in a property management
          workspace on Rental Management System.
        </p>
        <p>
          To accept the invitation, log in or create an account using the email
          address this invitation was sent to.
        </p>
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
          <Link
            to={loginTo}
            style={{
              ...buttonStyle,
              background: "#1d4ed8",
              color: "#ffffff",
            }}
          >
            Log in to accept
          </Link>
          <Link
            to={registerTo}
            style={{
              ...buttonStyle,
              border: "1px solid #1d4ed8",
              color: "#1d4ed8",
            }}
          >
            Create an account
          </Link>
        </div>
      </Shell>
    );
  }

  if (state === "success") {
    return (
      <Shell>
        <h1>Invitation accepted</h1>
        <p>
          {workspaceName
            ? `You are now a member of ${workspaceName}.`
            : message}
        </p>
        <Link to="/workspaces">Go to your workspaces</Link>
      </Shell>
    );
  }

  if (state === "error") {
    return (
      <Shell>
        <h1>Invitation not accepted</h1>
        <p style={{ color: "crimson" }}>{message}</p>
        <p style={{ color: "#555" }}>
          Signed in as {user.email}. If this invitation was sent to a different
          address, log in with that account and try again.
        </p>
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={handleSwitchAccount}
            disabled={isLoggingOut}
            style={{
              ...buttonStyle,
              border: "1px solid #1d4ed8",
              color: "#1d4ed8",
              background: "transparent",
              cursor: "pointer",
            }}
          >
            {isLoggingOut ? "Logging out..." : "Log out and use another account"}
          </button>
          <Link to="/workspaces">Go to your workspaces</Link>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <p>Accepting your invitation...</p>
    </Shell>
  );
}

export default AcceptInvitationPage;
