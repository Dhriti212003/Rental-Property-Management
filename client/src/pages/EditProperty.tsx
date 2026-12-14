import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { PropertyForm } from "../components/properties/PropertyForm";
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
    return <p style={{ padding: "2rem", fontFamily: "system-ui" }}>Loading...</p>;
  }

  if (error) {
    return (
      <div style={{ padding: "2rem", fontFamily: "system-ui" }}>
        <p style={{ color: "crimson" }}>{error}</p>
        <Link to={`/workspaces/${workspaceId}/properties`}>
          Back to properties
        </Link>
      </div>
    );
  }

  if (!property) {
    return null;
  }

  return (
    <div style={{ maxWidth: 720, margin: "3rem auto", fontFamily: "system-ui" }}>
      <Link to={`/workspaces/${workspaceId}/properties/${propertyId}`}>
        ← Back to property
      </Link>
      <h1>Edit property</h1>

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
