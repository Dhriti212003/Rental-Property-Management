import { useState, type FormEvent } from "react";

import type {
  Unit,
  UnitAreaUnit,
  UnitFormPayload,
  UnitType,
} from "../../types/unit";
import { formatEnum } from "../../utils/format";
import { Alert } from "../ui/Alert";
import { Button } from "../ui/Button";
import { Field } from "../ui/Field";
import { Input, Select, Textarea } from "../ui/inputs";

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
    <form className="ui-stack" onSubmit={handleSubmit}>
      <div className="ui-form-grid">
        <Field htmlFor="unit-number" label="Unit number" required>
          <Input
            id="unit-number"
            type="text"
            value={unitNumber}
            onChange={(event) => setUnitNumber(event.target.value)}
            placeholder="e.g. A-101"
            required
            maxLength={30}
          />
        </Field>

        <Field htmlFor="unit-type" label="Unit type">
          <Select
            id="unit-type"
            value={unitType}
            onChange={(event) => setUnitType(event.target.value as UnitType)}
          >
            {UNIT_TYPES.map((type) => (
              <option key={type} value={type}>
                {formatEnum(type)}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <div className="ui-form-grid ui-form-grid--three">
        <Field htmlFor="unit-floor" label="Floor">
          <Input
            id="unit-floor"
            type="number"
            value={floor}
            onChange={(event) => setFloor(event.target.value)}
          />
        </Field>

        <Field htmlFor="unit-bedrooms" label="Bedrooms">
          <Input
            id="unit-bedrooms"
            type="number"
            min={0}
            value={bedrooms}
            onChange={(event) => setBedrooms(event.target.value)}
          />
        </Field>

        <Field htmlFor="unit-bathrooms" label="Bathrooms">
          <Input
            id="unit-bathrooms"
            type="number"
            min={0}
            step="0.5"
            value={bathrooms}
            onChange={(event) => setBathrooms(event.target.value)}
          />
        </Field>
      </div>

      <div className="ui-form-grid ui-form-grid--three">
        <Field htmlFor="unit-area" label="Area">
          <Input
            id="unit-area"
            type="number"
            min={0}
            value={areaValue}
            onChange={(event) => setAreaValue(event.target.value)}
          />
        </Field>

        <Field htmlFor="unit-area-unit" label="Area unit">
          <Select
            id="unit-area-unit"
            value={areaUnit}
            onChange={(event) =>
              setAreaUnit(event.target.value as UnitAreaUnit)
            }
          >
            <option value="SQFT">Sq ft</option>
            <option value="SQM">Sq m</option>
          </Select>
        </Field>

        <Field htmlFor="unit-currency" label="Currency">
          <Input
            id="unit-currency"
            type="text"
            value={currency}
            onChange={(event) => setCurrency(event.target.value)}
            maxLength={3}
          />
        </Field>
      </div>

      <div className="ui-form-grid">
        <Field htmlFor="unit-rent" label="Monthly rent" required>
          <Input
            id="unit-rent"
            type="number"
            min={0}
            value={monthlyRent}
            onChange={(event) => setMonthlyRent(event.target.value)}
            required
          />
        </Field>

        <Field htmlFor="unit-deposit" label="Security deposit">
          <Input
            id="unit-deposit"
            type="number"
            min={0}
            value={securityDeposit}
            onChange={(event) => setSecurityDeposit(event.target.value)}
          />
        </Field>
      </div>

      {mode === "create" ? (
        <Field
          htmlFor="unit-status"
          label="Initial status"
          hint="Units start as available unless you choose otherwise."
        >
          <Select
            id="unit-status"
            value={status}
            onChange={(event) =>
              setStatus(event.target.value as CreatableStatus)
            }
          >
            {CREATABLE_STATUSES.map((option) => (
              <option key={option} value={option}>
                {formatEnum(option)}
              </option>
            ))}
          </Select>
        </Field>
      ) : null}

      <Field
        htmlFor="unit-amenities"
        label="Amenities"
        hint="Separate multiple amenities with commas."
      >
        <Input
          id="unit-amenities"
          type="text"
          value={amenities}
          onChange={(event) => setAmenities(event.target.value)}
          placeholder="Balcony, Air conditioning, Parking"
        />
      </Field>

      <Field htmlFor="unit-description" label="Description">
        <Textarea
          id="unit-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Optional notes about this unit..."
          maxLength={2000}
          rows={3}
        />
      </Field>

      {error ? <Alert tone="danger">{error}</Alert> : null}

      <div className="ui-inline">
        <Button
          type="submit"
          isLoading={isSubmitting}
          loadingLabel="Saving..."
        >
          {submitLabel}
        </Button>
        {onCancel ? (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
      </div>
    </form>
  );
};
