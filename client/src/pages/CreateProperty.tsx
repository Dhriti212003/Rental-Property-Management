import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { PropertyForm } from "../components/properties/PropertyForm";
import { getButtonClassName } from "../components/ui/buttonStyles";
import { PageHeader } from "../components/ui/PageHeader";
import { createPropertyRequest } from "../services/properties";
import { getErrorMessage } from "../utils/getErrorMessage";
import type {
  CreatePropertyInput,
  PropertyFormPayload,
} from "../types/property";

function CreatePropertyPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const navigate = useNavigate();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (payload: PropertyFormPayload) => {
    if (!workspaceId) {
      return;
    }

    const input: CreatePropertyInput = {
      name: payload.name,
      description: payload.description ?? undefined,
      propertyType: payload.propertyType,
      address: payload.address,
      amenities: payload.amenities,
      images: payload.images,
      ownerUserId: payload.ownerUserId,
    };

    setError("");
    setIsSubmitting(true);

    try {
      const data = await createPropertyRequest(workspaceId, input);
      navigate(`/workspaces/${workspaceId}/properties/${data.property.id}`);
    } catch (submitError) {
      setError(getErrorMessage(submitError));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="entity-form-page">
      <PageHeader
        eyebrow="New property"
        title="Add a property"
        description="Create the property record first. New properties start as unlisted, and publishing is a separate action."
        breadcrumbs={[
          { label: "Workspaces", to: "/workspaces" },
          { label: "Workspace", to: `/workspaces/${workspaceId}` },
          {
            label: "Properties",
            to: `/workspaces/${workspaceId}/properties`,
          },
          { label: "Add property" },
        ]}
        actions={
          <Link
            to={`/workspaces/${workspaceId}/properties`}
            className={getButtonClassName({ variant: "outline" })}
          >
            <ArrowLeft size={15} aria-hidden="true" />
            Back to properties
          </Link>
        }
      />

      <PropertyForm
        mode="create"
        submitLabel="Create property"
        isSubmitting={isSubmitting}
        error={error}
        onSubmit={handleSubmit}
      />
    </div>
  );
}

export default CreatePropertyPage;
