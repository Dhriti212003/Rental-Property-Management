import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { PropertyForm } from "../components/properties/PropertyForm";
import { Alert } from "../components/ui/Alert";
import { getButtonClassName } from "../components/ui/buttonStyles";
import { LoadingState } from "../components/ui/LoadingState";
import { PageHeader } from "../components/ui/PageHeader";
import {
  getPropertyRequest,
  updatePropertyRequest,
} from "../services/properties";
import { getErrorMessage } from "../utils/getErrorMessage";
import type {
  Property,
  PropertyFormPayload,
  UpdatePropertyInput,
} from "../types/property";

function EditPropertyPage() {
  const { workspaceId, propertyId } = useParams<{
    workspaceId: string;
    propertyId: string;
  }>();
  const navigate = useNavigate();

  const [property, setProperty] = useState<Property | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    if (!workspaceId || !propertyId) {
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
        const data = await getPropertyRequest(workspaceId, propertyId);

        if (isActive) {
          setProperty(data.property);
        }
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
  }, [workspaceId, propertyId]);

  const handleSubmit = async (payload: PropertyFormPayload) => {
    if (!workspaceId || !propertyId) {
      return;
    }

    const input: UpdatePropertyInput = {
      name: payload.name,
      description: payload.description,
      propertyType: payload.propertyType,
      address: payload.address,
      amenities: payload.amenities,
      images: payload.images,
      ownerUserId: payload.ownerUserId,
    };

    setSubmitError("");
    setIsSubmitting(true);

    try {
      await updatePropertyRequest(workspaceId, propertyId, input);
      navigate(`/workspaces/${workspaceId}/properties/${propertyId}`);
    } catch (submitFailure) {
      setSubmitError(getErrorMessage(submitFailure));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return <LoadingState label="Loading property..." />;
  }

  if (error) {
    return (
      <div>
        <PageHeader
          title="Property unavailable"
          description="The property could not be loaded."
          breadcrumbs={[
            { label: "Workspaces", to: "/workspaces" },
            { label: "Workspace", to: `/workspaces/${workspaceId}` },
            {
              label: "Properties",
              to: `/workspaces/${workspaceId}/properties`,
            },
            { label: "Edit property" },
          ]}
        />
        <Alert tone="danger" title="Could not load this property">
          {error}
        </Alert>
        <p className="u-mt-4">
          <Link to={`/workspaces/${workspaceId}/properties`}>
            Back to properties
          </Link>
        </p>
      </div>
    );
  }

  if (!property) {
    return null;
  }

  return (
    <div className="entity-form-page">
      <PageHeader
        eyebrow="Property settings"
        title={`Edit ${property.name}`}
        description="Update property details, address, amenities, and media. Changes apply immediately."
        breadcrumbs={[
          { label: "Workspaces", to: "/workspaces" },
          { label: "Workspace", to: `/workspaces/${workspaceId}` },
          {
            label: "Properties",
            to: `/workspaces/${workspaceId}/properties`,
          },
          {
            label: property.name,
            to: `/workspaces/${workspaceId}/properties/${propertyId}`,
          },
          { label: "Edit" },
        ]}
        actions={
          <Link
            to={`/workspaces/${workspaceId}/properties/${propertyId}`}
            className={getButtonClassName({ variant: "outline" })}
          >
            <ArrowLeft size={15} aria-hidden="true" />
            Back to property
          </Link>
        }
      />

      <PropertyForm
        mode="edit"
        initialValues={property}
        submitLabel="Save changes"
        isSubmitting={isSubmitting}
        error={submitError}
        onSubmit={handleSubmit}
      />
    </div>
  );
}

export default EditPropertyPage;
