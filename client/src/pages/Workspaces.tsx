import {
  ArrowRight,
  Building2,
  LayoutGrid,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../context/auth-context";
import { useWorkspaces } from "../context/workspace-context";
import { Alert } from "../components/ui/Alert";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import {
  Card,
  CardBody,
  CardHeader,
} from "../components/ui/Card";
import { EmptyState } from "../components/ui/EmptyState";
import { Field } from "../components/ui/Field";
import { Input, Select } from "../components/ui/inputs";
import { LoadingState } from "../components/ui/LoadingState";
import { PageHeader } from "../components/ui/PageHeader";
import { getErrorMessage } from "../utils/getErrorMessage";
import { formatRole, formatWorkspaceType } from "../utils/format";
import type { WorkspaceType } from "../types/workspace";

function WorkspacesPage() {
  const { user } = useAuth();
  const {
    workspaces,
    isLoading,
    error,
    createWorkspace,
    selectWorkspace,
  } = useWorkspaces();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [type, setType] = useState<WorkspaceType>("INDIVIDUAL");
  const [formError, setFormError] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    if (window.location.hash !== "#create-workspace") {
      return;
    }

    const frame = window.requestAnimationFrame(() => {
      document
        .getElementById("create-workspace")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    return () => window.cancelAnimationFrame(frame);
  }, []);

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

  const focusCreateForm = () => {
    document
      .getElementById("create-workspace")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div>
      <PageHeader
        eyebrow="Portfolio"
        title="Your workspaces"
        description="Choose a workspace to manage its properties, team, and access. Each workspace keeps its data and permissions separate."
        actions={
          <Button
            onClick={focusCreateForm}
            icon={<LayoutGrid size={16} aria-hidden="true" />}
          >
            New workspace
          </Button>
        }
      />

      <div className="workspace-layout">
        <div>
          <div className="workspace-section__header">
            <div>
              <h2 className="workspace-section__title">All workspaces</h2>
              <p className="workspace-section__description">
                {user ? `Signed in as ${user.email}` : "Your portfolio"}
              </p>
            </div>
            {workspaces.length > 0 ? (
              <Badge tone="neutral">
                {workspaces.length} total
              </Badge>
            ) : null}
          </div>

          {error ? (
            <div className="u-mb-4">
              <Alert tone="danger" title="Could not load workspaces">
                {error}
              </Alert>
            </div>
          ) : null}

          {isLoading ? (
            <LoadingState label="Loading workspaces..." />
          ) : workspaces.length === 0 ? (
            <EmptyState
              icon={Building2}
              title="No workspaces yet"
              description="Create your first workspace to organize properties, units, and the people who manage them."
              action={
                <Button onClick={focusCreateForm} variant="soft">
                  Create a workspace
                </Button>
              }
            />
          ) : (
            <div className="workspace-grid">
              {workspaces.map((workspace) => (
                <article className="workspace-card" key={workspace.id}>
                  <div className="workspace-card__top">
                    <span className="workspace-card__icon">
                      <Building2 size={20} aria-hidden="true" />
                    </span>
                    <Badge tone="brand">{formatRole(workspace.role)}</Badge>
                  </div>
                  <h2 className="workspace-card__name">{workspace.name}</h2>
                  <p className="workspace-card__meta">
                    {formatWorkspaceType(workspace.type)} workspace
                  </p>
                  <div className="workspace-card__footer">
                    <span className="workspace-card__label">
                      {formatRole(workspace.role)} access
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openWorkspace(workspace.id)}
                    >
                      Open
                      <ArrowRight size={15} aria-hidden="true" />
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        <aside className="workspace-aside" id="create-workspace">
          <Card elevated>
            <CardHeader
              title="Create a workspace"
              description="Start an individual or company portfolio. You will be the owner."
            />
            <CardBody>
              <form className="ui-stack" onSubmit={handleCreate}>
                <Field htmlFor="workspace-name" label="Workspace name" required>
                  <Input
                    id="workspace-name"
                    type="text"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="e.g. Northside Rentals"
                    minLength={2}
                    maxLength={80}
                    required
                  />
                </Field>

                <Field
                  htmlFor="workspace-type"
                  label="Workspace type"
                  hint="Company workspaces are ideal for shared teams."
                >
                  <Select
                    id="workspace-type"
                    value={type}
                    onChange={(event) =>
                      setType(event.target.value as WorkspaceType)
                    }
                  >
                    <option value="INDIVIDUAL">Individual</option>
                    <option value="COMPANY">Company</option>
                  </Select>
                </Field>

                {formError ? <Alert tone="danger">{formError}</Alert> : null}

                <Button
                  type="submit"
                  block
                  isLoading={isCreating}
                  loadingLabel="Creating..."
                  icon={<Building2 size={16} aria-hidden="true" />}
                >
                  Create workspace
                </Button>
              </form>
            </CardBody>
          </Card>

          <Card soft>
            <CardBody tight>
              <div className="ui-stack ui-stack--sm">
                <div className="workspace-link-row">
                  <ShieldCheck size={16} aria-hidden="true" />
                  <span>
                    Roles and permissions are enforced by the server, not just
                    the interface.
                  </span>
                </div>
                <div className="workspace-link-row">
                  <Mail size={16} aria-hidden="true" />
                  <span>
                    Have an invitation? Open the link from your email to join
                    automatically.
                  </span>
                </div>
              </div>
            </CardBody>
          </Card>
        </aside>
      </div>
    </div>
  );
}

export default WorkspacesPage;
