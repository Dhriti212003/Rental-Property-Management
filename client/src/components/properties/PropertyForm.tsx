import { useState, type FormEvent } from "react";

import type {
  Property,
  PropertyFormPayload,
  PropertyType,
} from "../../types/property";

const PROPERTY_TYPES: PropertyType[] = [
  "APARTMENT",
  "HOUSE",
  "VILLA",
  "COMMERCIAL",
  "OFFICE",
  "PG",
  "OTHER",
];

const fieldStyle = {
  width: "100%",
  padding: "0.5rem",
  boxSizing: "border-box" as const,
};

const rowStyle = { marginBottom: "0.75rem" };

const splitList = (value: string) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

type PropertyFormProps = {
  initialValues?: Property | null;
  mode: "create" | "edit";
  submitLabel: string;
  isSubmitting: boolean;
  error?: string;
  onSubmit: (payload: PropertyFormPayload) => void;
};

export const PropertyForm = ({
  initialValues,
  mode,
  submitLabel,
  isSubmitting,
  error,
  onSubmit,
}: PropertyFormProps) => {
  const [name, setName] = useState(initialValues?.name ?? "");
  const [description, setDescription] = useState(
    initialValues?.description ?? "",
  );
  const [propertyType, setPropertyType] = useState<PropertyType>(
    initialValues?.propertyType ?? "APARTMENT",
  );
  const [street, setStreet] = useState(initialValues?.address?.street ?? "");
  const [area, setArea] = useState(initialValues?.address?.area ?? "");
  const [city, setCity] = useState(initialValues?.address?.city ?? "");
  const [state, setState] = useState(initialValues?.address?.state ?? "");
  const [postalCode, setPostalCode] = useState(
    initialValues?.address?.postalCode ?? "",
  );
  const [country, setCountry] = useState(
    initialValues?.address?.country ?? "India",
  );
  const [amenities, setAmenities] = useState(
    (initialValues?.amenities ?? []).join(", "),
  );
  const [imageUrls, setImageUrls] = useState(
    (initialValues?.images ?? []).map((image) => image.url).join(", "),
  );
  const [ownerUserId, setOwnerUserId] = useState(
    initialValues?.ownerUserId ?? "",
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedDescription = description.trim();

    onSubmit({
      name: name.trim(),
      description:
        mode === "create"
          ? trimmedDescription || undefined
          : trimmedDescription || null,
      propertyType,
      address: {
        street: street.trim(),
        area: area.trim() || undefined,
        city: city.trim(),
        state: state.trim(),
        postalCode: postalCode.trim() || undefined,
        country: country.trim(),
      },
      amenities: splitList(amenities),
      images: splitList(imageUrls).map((url) => ({ url })),
      ownerUserId: ownerUserId.trim() || null,
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <div style={rowStyle}>
        <label htmlFor="property-name">Name</label>
        <input
          id="property-name"
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          minLength={2}
          maxLength={120}
          required
          style={fieldStyle}
        />
      </div>

      <div style={rowStyle}>
        <label htmlFor="property-type">Property type</label>
        <select
          id="property-type"
          value={propertyType}
          onChange={(event) =>
            setPropertyType(event.target.value as PropertyType)
          }
          style={fieldStyle}
        >
          {PROPERTY_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
      </div>

      <div style={rowStyle}>
        <label htmlFor="property-description">Description</label>
        <textarea
          id="property-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={2000}
          rows={3}
          style={fieldStyle}
        />
      </div>

      <fieldset
        style={{ border: "1px solid #ddd", padding: "0.75rem", marginBottom: "0.75rem" }}
      >
        <legend>Address</legend>

        <div style={rowStyle}>
          <label htmlFor="property-street">Street</label>
          <input
            id="property-street"
            type="text"
            value={street}
            onChange={(event) => setStreet(event.target.value)}
            required
            maxLength={200}
            style={fieldStyle}
          />
        </div>

        <div style={rowStyle}>
          <label htmlFor="property-area">Area</label>
          <input
            id="property-area"
            type="text"
            value={area}
            onChange={(event) => setArea(event.target.value)}
            maxLength={120}
            style={fieldStyle}
          />
        </div>

        <div style={rowStyle}>
          <label htmlFor="property-city">City</label>
          <input
            id="property-city"
            type="text"
            value={city}
            onChange={(event) => setCity(event.target.value)}
            required
            maxLength={120}
            style={fieldStyle}
          />
        </div>

        <div style={rowStyle}>
          <label htmlFor="property-state">State</label>
          <input
            id="property-state"
            type="text"
            value={state}
            onChange={(event) => setState(event.target.value)}
            required
            maxLength={120}
            style={fieldStyle}
          />
        </div>

        <div style={rowStyle}>
          <label htmlFor="property-postal-code">Postal code</label>
          <input
            id="property-postal-code"
            type="text"
            value={postalCode}
            onChange={(event) => setPostalCode(event.target.value)}
            maxLength={20}
            style={fieldStyle}
          />
        </div>

        <div style={rowStyle}>
          <label htmlFor="property-country">Country</label>
          <input
            id="property-country"
            type="text"
            value={country}
            onChange={(event) => setCountry(event.target.value)}
            required
            minLength={2}
            maxLength={120}
            style={fieldStyle}
          />
        </div>
      </fieldset>

      <div style={rowStyle}>
        <label htmlFor="property-amenities">Amenities (comma separated)</label>
        <input
          id="property-amenities"
          type="text"
          value={amenities}
          onChange={(event) => setAmenities(event.target.value)}
          style={fieldStyle}
        />
      </div>

      <div style={rowStyle}>
        <label htmlFor="property-images">Image URLs (comma separated)</label>
        <input
          id="property-images"
          type="text"
          value={imageUrls}
          onChange={(event) => setImageUrls(event.target.value)}
          style={fieldStyle}
        />
      </div>

      <div style={rowStyle}>
        <label htmlFor="property-owner">Owner user id (optional)</label>
        <input
          id="property-owner"
          type="text"
          value={ownerUserId}
          onChange={(event) => setOwnerUserId(event.target.value)}
          style={fieldStyle}
        />
      </div>

      {error ? <p style={{ color: "crimson" }}>{error}</p> : null}

      <button
        type="submit"
        disabled={isSubmitting}
        style={{ padding: "0.5rem 1rem" }}
      >
        {isSubmitting ? "Saving..." : submitLabel}
      </button>
    </form>
  );
};
