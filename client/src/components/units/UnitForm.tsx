import { useState, type FormEvent } from "react";

import type {
  Unit,
  UnitAreaUnit,
  UnitFormPayload,
  UnitType,
} from "../../types/unit";

const UNIT_TYPES: UnitType[] = [
  "STUDIO",
  "1BHK",
  "2BHK",
  "3BHK",
  "4BHK",
  "OFFICE",
  "SHOP",
  "OTHER",
];

const CREATABLE_STATUSES = ["AVAILABLE", "MAINTENANCE", "INACTIVE"] as const;

type CreatableStatus = (typeof CREATABLE_STATUSES)[number];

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

const parseNumber = (value: string, fallback: number) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const initialCreatableStatus = (unit?: Unit | null): CreatableStatus => {
  const status = unit?.status;
  return status === "INACTIVE" || status === "MAINTENANCE"
    ? status
    : "AVAILABLE";
};

type UnitFormProps = {
  initialValues?: Unit | null;
  mode: "create" | "edit";
  submitLabel: string;
  isSubmitting: boolean;
  error?: string;
  onSubmit: (payload: UnitFormPayload) => void;
  onCancel?: () => void;
};

export const UnitForm = ({
  initialValues,
  mode,
  submitLabel,
  isSubmitting,
  error,
  onSubmit,
  onCancel,
}: UnitFormProps) => {
  const [unitNumber, setUnitNumber] = useState(
    initialValues?.unitNumber ?? "",
  );
  const [unitType, setUnitType] = useState<UnitType>(
    initialValues?.unitType ?? "1BHK",
  );
  const [floor, setFloor] = useState(
    initialValues?.floor === null || initialValues?.floor === undefined
      ? ""
      : String(initialValues.floor),
  );
  const [bedrooms, setBedrooms] = useState(
    String(initialValues?.bedrooms ?? 0),
  );
  const [bathrooms, setBathrooms] = useState(
    String(initialValues?.bathrooms ?? 0),
  );
  const [areaValue, setAreaValue] = useState(
    initialValues?.area ? String(initialValues.area.value) : "",
  );
  const [areaUnit, setAreaUnit] = useState<UnitAreaUnit>(
    initialValues?.area?.unit ?? "SQFT",
  );
  const [monthlyRent, setMonthlyRent] = useState(
    initialValues ? String(initialValues.monthlyRent) : "",
  );
  const [securityDeposit, setSecurityDeposit] = useState(
    String(initialValues?.securityDeposit ?? 0),
  );
  const [currency, setCurrency] = useState(initialValues?.currency ?? "INR");
  const [amenities, setAmenities] = useState(
    (initialValues?.amenities ?? []).join(", "),
  );
  const [description, setDescription] = useState(
    initialValues?.description ?? "",
  );
  const [status, setStatus] = useState<CreatableStatus>(
    initialCreatableStatus(initialValues),
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedDescription = description.trim();

    const payload: UnitFormPayload = {
      unitNumber: unitNumber.trim(),
      unitType,
      floor: floor.trim() === "" ? null : parseNumber(floor, 0),
      bedrooms: parseNumber(bedrooms, 0),
      bathrooms: parseNumber(bathrooms, 0),
      area:
        areaValue.trim() === ""
          ? undefined
          : { value: parseNumber(areaValue, 0), unit: areaUnit },
      monthlyRent: parseNumber(monthlyRent, 0),
      securityDeposit: parseNumber(securityDeposit, 0),
      currency: currency.trim().toUpperCase(),
      amenities: splitList(amenities),
      description:
        mode === "create"
          ? trimmedDescription || undefined
          : trimmedDescription || null,
    };

    if (mode === "create") {
      payload.status = status;
    }

    onSubmit(payload);
  };

  return (
    <form onSubmit={handleSubmit}>
      <div style={rowStyle}>
        <label htmlFor="unit-number">Unit number</label>
        <input
          id="unit-number"
          type="text"
          value={unitNumber}
          onChange={(event) => setUnitNumber(event.target.value)}
          required
          maxLength={30}
          style={fieldStyle}
        />
      </div>

      <div style={rowStyle}>
        <label htmlFor="unit-type">Unit type</label>
        <select
          id="unit-type"
          value={unitType}
          onChange={(event) => setUnitType(event.target.value as UnitType)}
          style={fieldStyle}
        >
          {UNIT_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
      </div>

      <div style={{ display: "flex", gap: "0.75rem", marginBottom: "0.75rem" }}>
        <div style={{ flex: 1 }}>
          <label htmlFor="unit-floor">Floor</label>
          <input
            id="unit-floor"
            type="number"
            value={floor}
            onChange={(event) => setFloor(event.target.value)}
            style={fieldStyle}
          />
        </div>
        <div style={{ flex: 1 }}>
          <label htmlFor="unit-bedrooms">Bedrooms</label>
          <input
            id="unit-bedrooms"
            type="number"
            min={0}
            value={bedrooms}
            onChange={(event) => setBedrooms(event.target.value)}
            style={fieldStyle}
          />
        </div>
        <div style={{ flex: 1 }}>
          <label htmlFor="unit-bathrooms">Bathrooms</label>
          <input
            id="unit-bathrooms"
            type="number"
            min={0}
            step="0.5"
            value={bathrooms}
            onChange={(event) => setBathrooms(event.target.value)}
            style={fieldStyle}
          />
        </div>
      </div>

      <div style={{ display: "flex", gap: "0.75rem", marginBottom: "0.75rem" }}>
        <div style={{ flex: 2 }}>
          <label htmlFor="unit-area">Area</label>
          <input
            id="unit-area"
            type="number"
            min={0}
            value={areaValue}
            onChange={(event) => setAreaValue(event.target.value)}
            style={fieldStyle}
          />
        </div>
        <div style={{ flex: 1 }}>
          <label htmlFor="unit-area-unit">Area unit</label>
          <select
            id="unit-area-unit"
            value={areaUnit}
            onChange={(event) =>
              setAreaUnit(event.target.value as UnitAreaUnit)
            }
            style={fieldStyle}
          >
            <option value="SQFT">SQFT</option>
            <option value="SQM">SQM</option>
          </select>
        </div>
      </div>

      <div style={{ display: "flex", gap: "0.75rem", marginBottom: "0.75rem" }}>
        <div style={{ flex: 1 }}>
          <label htmlFor="unit-rent">Monthly rent</label>
          <input
            id="unit-rent"
            type="number"
            min={0}
            value={monthlyRent}
            onChange={(event) => setMonthlyRent(event.target.value)}
            required
            style={fieldStyle}
          />
        </div>
        <div style={{ flex: 1 }}>
          <label htmlFor="unit-deposit">Security deposit</label>
          <input
            id="unit-deposit"
            type="number"
            min={0}
            value={securityDeposit}
            onChange={(event) => setSecurityDeposit(event.target.value)}
            style={fieldStyle}
          />
        </div>
        <div style={{ flex: 1 }}>
          <label htmlFor="unit-currency">Currency</label>
          <input
            id="unit-currency"
            type="text"
            value={currency}
            onChange={(event) => setCurrency(event.target.value)}
            maxLength={3}
            style={fieldStyle}
          />
        </div>
      </div>

      {mode === "create" ? (
        <div style={rowStyle}>
          <label htmlFor="unit-status">Initial status</label>
          <select
            id="unit-status"
            value={status}
            onChange={(event) =>
              setStatus(event.target.value as CreatableStatus)
            }
            style={fieldStyle}
          >
            {CREATABLE_STATUSES.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      <div style={rowStyle}>
        <label htmlFor="unit-amenities">Amenities (comma separated)</label>
        <input
          id="unit-amenities"
          type="text"
          value={amenities}
          onChange={(event) => setAmenities(event.target.value)}
          style={fieldStyle}
        />
      </div>

      <div style={rowStyle}>
        <label htmlFor="unit-description">Description</label>
        <textarea
          id="unit-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={2000}
          rows={2}
          style={fieldStyle}
        />
      </div>

      {error ? <p style={{ color: "crimson" }}>{error}</p> : null}

      <div style={{ display: "flex", gap: "0.5rem" }}>
        <button
          type="submit"
          disabled={isSubmitting}
          style={{ padding: "0.5rem 1rem" }}
        >
          {isSubmitting ? "Saving..." : submitLabel}
        </button>
        {onCancel ? (
          <button type="button" onClick={onCancel} style={{ padding: "0.5rem 1rem" }}>
            Cancel
          </button>
        ) : null}
      </div>
    </form>
  );
};
