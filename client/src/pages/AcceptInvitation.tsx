import {
  ArrowLeft,
  Link2Off,
  Mail,
  MailCheck,
  ShieldAlert,
  UserPlus,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { AuthLayout } from "../components/layout/AuthLayout";
import { BrandMark } from "../components/layout/BrandMark";
import { Alert } from "../components/ui/Alert";
import { Button } from "../components/ui/Button";
import { getButtonClassName } from "../components/ui/buttonStyles";
import { LoadingState } from "../components/ui/LoadingState";
import { useAuth } from "../context/auth-context";
import { useWorkspaces } from "../context/workspace-context";
import { acceptInvitationRequest } from "../services/workspaces";
import { getErrorMessage } from "../utils/getErrorMessage";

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
      <AuthLayout wide>
        <div className="auth-card__brand">
          <BrandMark />
        </div>
        <div className="auth-state">
          <span className="auth-state__icon">
            <Link2Off size={26} aria-hidden="true" />
          </span>
          <h1 className="auth-state__title">Invalid invitation link</h1>
          <p className="auth-state__description">
            This link is missing its invitation token. Please open the complete
            link from your invitation email.
          </p>
          <div className="auth-state__actions">
            <Link to="/login" className={getButtonClassName()}>
              Go to login
            </Link>
          </div>
        </div>
      </AuthLayout>
    );
  }

  if (isLoading) {
    return (
      <AuthLayout wide>
        <div className="auth-card__brand">
          <BrandMark />
        </div>
        <LoadingState label="Checking your session..." />
      </AuthLayout>
    );
  }

  if (!user) {
    const redirect = `/accept-invitation?token=${encodeURIComponent(token)}`;
    const loginTo = `/login?redirect=${encodeURIComponent(redirect)}`;
    const registerTo = `/register?redirect=${encodeURIComponent(redirect)}`;

    return (
      <AuthLayout wide>
        <div className="auth-card__brand">
          <BrandMark />
        </div>
        <div className="auth-state">
          <span className="auth-state__icon">
            <Mail size={26} aria-hidden="true" />
          </span>
          <p className="ui-page-header__eyebrow">You have an invitation</p>
          <h1 className="auth-state__title">Join your team workspace</h1>
          <p className="auth-state__description">
            You have been invited to collaborate on Rental Management. Log in or
            create an account using the email address this invitation was sent
            to.
          </p>
          <div className="auth-state__actions">
            <Link to={loginTo} className={getButtonClassName()}>
              Log in to accept
            </Link>
            <Link
              to={registerTo}
              className={getButtonClassName({ variant: "outline" })}
            >
              <UserPlus size={16} aria-hidden="true" />
              Create an account
            </Link>
          </div>
        </div>
      </AuthLayout>
    );
  }

  if (state === "success") {
    return (
      <AuthLayout wide>
        <div className="auth-card__brand">
          <BrandMark />
        </div>
        <div className="auth-state">
          <span className="auth-state__icon">
            <MailCheck size={28} aria-hidden="true" />
          </span>
          <p className="ui-page-header__eyebrow">Invitation accepted</p>
          <h1 className="auth-state__title">Welcome aboard</h1>
          <p className="auth-state__description">
            {workspaceName
              ? `You are now a member of ${workspaceName}.`
              : message}
          </p>
          <div className="auth-state__actions">
            <Link to="/workspaces" className={getButtonClassName()}>
              Go to your workspaces
            </Link>
          </div>
        </div>
      </AuthLayout>
    );
  }

  if (state === "error") {
    return (
      <AuthLayout wide>
        <div className="auth-card__brand">
          <BrandMark />
        </div>
        <div className="auth-state">
          <span className="auth-state__icon auth-state__icon--danger">
            <ShieldAlert size={27} aria-hidden="true" />
          </span>
          <p className="ui-page-header__eyebrow">Invitation not accepted</p>
          <h1 className="auth-state__title">We could not add you yet</h1>
          <Alert tone="danger">{message}</Alert>
          <p className="auth-state__description auth-state__description--spaced">
            Signed in as {user.email}. If this invitation was sent to a
            different address, log in with that account and try again.
          </p>
          <div className="auth-state__actions">
            <Button
              type="button"
              variant="outline"
              onClick={handleSwitchAccount}
              isLoading={isLoggingOut}
              loadingLabel="Logging out..."
            >
              Log out and use another account
            </Button>
            <Link
              to="/workspaces"
              className={getButtonClassName({ variant: "ghost" })}
            >
              <ArrowLeft size={15} aria-hidden="true" />
              Go to your workspaces
            </Link>
          </div>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout wide>
      <div className="auth-card__brand">
        <BrandMark />
      </div>
      <div className="auth-state">
        <span className="auth-state__icon">
          <Mail size={26} aria-hidden="true" />
        </span>
        <h1 className="auth-state__title">Accepting your invitation</h1>
        <p className="auth-state__description">
          Verifying your invitation and adding you to the workspace...
        </p>
        <LoadingState label="Accepting invitation..." />
      </div>
    </AuthLayout>
  );
}

export default AcceptInvitationPage;
