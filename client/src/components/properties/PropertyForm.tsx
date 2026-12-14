import { Building2, ListChecks, MapPin } from "lucide-react";
import { useState, type FormEvent } from "react";

import type {
  Property,
  PropertyFormPayload,
  PropertyType,
} from "../../types/property";
import { formatEnum } from "../../utils/format";
import { Alert } from "../ui/Alert";
import { Button } from "../ui/Button";
import { Field } from "../ui/Field";
import { Input, Select, Textarea } from "../ui/inputs";

const PROPERTY_TYPES: PropertyType[] = [
  "APARTMENT",
  "HOUSE",
  "VILLA",
  "COMMERCIAL",
  "OFFICE",
  "PG",
  "OTHER",
];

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
    <form className="entity-form" onSubmit={handleSubmit}>
      <section className="entity-form__section">
        <div className="entity-form__section-header">
          <span className="entity-form__section-icon">
            <Building2 size={18} aria-hidden="true" />
          </span>
          <div>
            <h2 className="entity-form__section-title">Property details</h2>
            <p className="entity-form__section-description">
              Use a recognizable name and the type that best matches the
              property.
            </p>
          </div>
        </div>

        <div className="ui-form-grid">
          <Field htmlFor="property-name" label="Property name" required>
            <Input
              id="property-name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Lakeview Apartments"
              minLength={2}
              maxLength={120}
              required
            />
          </Field>

          <Field htmlFor="property-type" label="Property type">
            <Select
              id="property-type"
              value={propertyType}
              onChange={(event) =>
                setPropertyType(event.target.value as PropertyType)
              }
            >
              {PROPERTY_TYPES.map((type) => (
                <option key={type} value={type}>
                  {formatEnum(type)}
                </option>
              ))}
            </Select>
          </Field>

          <div className="ui-form-grid__full">
            <Field
              htmlFor="property-description"
              label="Description"
              hint="Optional. Add context that helps your team understand the property."
            >
              <Textarea
                id="property-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="A short description of the property..."
                maxLength={2000}
                rows={4}
              />
            </Field>
          </div>
        </div>
      </section>

      <section className="entity-form__section">
        <div className="entity-form__section-header">
          <span className="entity-form__section-icon">
            <MapPin size={18} aria-hidden="true" />
          </span>
          <div>
            <h2 className="entity-form__section-title">Address</h2>
            <p className="entity-form__section-description">
              A complete address makes properties easier to find and manage.
            </p>
          </div>
        </div>

        <div className="ui-form-grid">
          <div className="ui-form-grid__full">
            <Field htmlFor="property-street" label="Street" required>
              <Input
                id="property-street"
                type="text"
                value={street}
                onChange={(event) => setStreet(event.target.value)}
                placeholder="Street address"
                required
                maxLength={200}
              />
            </Field>
          </div>

          <Field htmlFor="property-area" label="Area">
            <Input
              id="property-area"
              type="text"
              value={area}
              onChange={(event) => setArea(event.target.value)}
              placeholder="Neighborhood or area"
              maxLength={120}
            />
          </Field>

          <Field htmlFor="property-city" label="City" required>
            <Input
              id="property-city"
              type="text"
              value={city}
              onChange={(event) => setCity(event.target.value)}
              required
              maxLength={120}
            />
          </Field>

          <Field htmlFor="property-state" label="State" required>
            <Input
              id="property-state"
              type="text"
              value={state}
              onChange={(event) => setState(event.target.value)}
              required
              maxLength={120}
            />
          </Field>

          <Field htmlFor="property-postal-code" label="Postal code">
            <Input
              id="property-postal-code"
              type="text"
              value={postalCode}
              onChange={(event) => setPostalCode(event.target.value)}
              maxLength={20}
            />
          </Field>

          <Field htmlFor="property-country" label="Country" required>
            <Input
              id="property-country"
              type="text"
              value={country}
              onChange={(event) => setCountry(event.target.value)}
              required
              minLength={2}
              maxLength={120}
            />
          </Field>
        </div>
      </section>

      <section className="entity-form__section">
        <div className="entity-form__section-header">
          <span className="entity-form__section-icon">
            <ListChecks size={18} aria-hidden="true" />
          </span>
          <div>
            <h2 className="entity-form__section-title">
              Amenities and media
            </h2>
            <p className="entity-form__section-description">
              Separate multiple values with commas.
            </p>
          </div>
        </div>

        <Field
          htmlFor="property-amenities"
          label="Amenities"
          hint="For example: Parking, Lift, Security, Power backup."
        >
          <Input
            id="property-amenities"
            type="text"
            value={amenities}
            onChange={(event) => setAmenities(event.target.value)}
            placeholder="Parking, Lift, Security"
          />
        </Field>

        <Field
          htmlFor="property-images"
          label="Image URLs"
          hint="Paste one or more public image URLs, separated by commas."
        >
          <Input
            id="property-images"
            type="text"
            value={imageUrls}
            onChange={(event) => setImageUrls(event.target.value)}
            placeholder="https://example.com/photo.jpg"
          />
        </Field>

        <Field
          htmlFor="property-owner"
          label="Owner user ID"
          hint="Optional. Leave blank if no owner account is assigned yet."
        >
          <Input
            id="property-owner"
            type="text"
            value={ownerUserId}
            onChange={(event) => setOwnerUserId(event.target.value)}
          />
        </Field>
      </section>

      {error ? <Alert tone="danger">{error}</Alert> : null}

      <div className="entity-form__actions">
        <Button
          type="submit"
          isLoading={isSubmitting}
          loadingLabel="Saving..."
        >
          {submitLabel}
        </Button>
      </div>
    </form>
  );
};
