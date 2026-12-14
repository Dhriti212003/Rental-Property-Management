import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { PropertyForm } from "../components/properties/PropertyForm";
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
    <div style={{ maxWidth: 720, margin: "3rem auto", fontFamily: "system-ui" }}>
      <Link to={`/workspaces/${workspaceId}/properties`}>
        ← Back to properties
      </Link>
      <h1>Add property</h1>
      <p style={{ color: "#555" }}>
        New properties start as unlisted. Publishing is a separate action.
      </p>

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
