import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";

import { Can } from "../components/Can";
import {
  ListingStatusBadge,
  PropertyStatusBadge,
} from "../components/properties/PropertyStatusBadge";
import { UnitForm } from "../components/units/UnitForm";
import { UnitStatusBadge } from "../components/units/UnitStatusBadge";
import {
  getPropertyRequest,
  updatePropertyListingStatusRequest,
  updatePropertyStatusRequest,
} from "../services/properties";
import {
  archiveUnitRequest,
  createUnitRequest,
  listUnitsRequest,
  updateUnitRequest,
  updateUnitStatusRequest,
} from "../services/units";
import { getErrorMessage } from "../utils/getErrorMessage";
import type { PaginationMeta } from "../types/pagination";
import type {
  Property,
  PropertyAddress,
  PropertyListingStatus,
  PropertyStatus,
  PropertySummary,
} from "../types/property";
import type {
  CreateUnitInput,
  ListUnitParams,
  Unit,
  UnitFormPayload,
  UnitStatus,
  UnitType,
  UpdateUnitInput,
} from "../types/unit";

const LISTING_OPTIONS: PropertyListingStatus[] = [
  "DRAFT",
  "UNLISTED",
  "PUBLISHED",
  "ARCHIVED",
];

const UNIT_STATUSES: UnitStatus[] = [
  "AVAILABLE",
  "RESERVED",
  "OCCUPIED",
  "MAINTENANCE",
  "INACTIVE",
];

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

const DEFAULT_UNIT_FILTERS: ListUnitParams = {
  page: 1,
  limit: 10,
  sort: "createdAt",
  order: "desc",
};

const formatAddress = (address: PropertyAddress | null) => {
  if (!address) {
    return "No address recorded";
  }

  return [address.street, address.area, address.city, address.state, address.country]
    .filter(Boolean)
    .join(", ");
};

const formatMoney = (value: number, currency: string) =>
  `${currency} ${value.toLocaleString()}`;

function PropertyDetailsPage() {
  const { workspaceId, propertyId } = useParams<{
    workspaceId: string;
    propertyId: string;
  }>();

  const [property, setProperty] = useState<Property | null>(null);
  const [summary, setSummary] = useState<PropertySummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [propertyReload, setPropertyReload] = useState(0);

  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [listingDraft, setListingDraft] =
    useState<PropertyListingStatus>("UNLISTED");
  const [isUpdatingListing, setIsUpdatingListing] = useState(false);

  const [units, setUnits] = useState<Unit[]>([]);
  const [unitPagination, setUnitPagination] = useState<PaginationMeta | null>(
    null,
  );
  const [unitsLoading, setUnitsLoading] = useState(true);
  const [unitsError, setUnitsError] = useState("");
  const [unitReload, setUnitReload] = useState(0);
  const [unitFilters, setUnitFilters] =
    useState<ListUnitParams>(DEFAULT_UNIT_FILTERS);
  const [draftUnitSearch, setDraftUnitSearch] = useState("");
  const [draftUnitStatus, setDraftUnitStatus] = useState<"" | UnitStatus>("");
  const [draftUnitType, setDraftUnitType] = useState<"" | UnitType>("");

  const [showCreateUnit, setShowCreateUnit] = useState(false);
  const [editingUnit, setEditingUnit] = useState<Unit | null>(null);
  const [isSavingUnit, setIsSavingUnit] = useState(false);
  const [unitFormError, setUnitFormError] = useState("");
  const [updatingUnitId, setUpdatingUnitId] = useState("");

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

        if (!isActive) {
          return;
        }

        setProperty(data.property);
        setSummary(data.summary);
        setListingDraft(data.property.listingStatus);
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
  }, [workspaceId, propertyId, propertyReload]);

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

      setUnitsLoading(true);
      setUnitsError("");

      try {
        const data = await listUnitsRequest(
          workspaceId,
          propertyId,
          unitFilters,
        );

        if (!isActive) {
          return;
        }

        setUnits(data.units);
        setUnitPagination(data.pagination);
      } catch (loadError) {
        if (isActive) {
          setUnitsError(getErrorMessage(loadError));
        }
      } finally {
        if (isActive) {
          setUnitsLoading(false);
        }
      }
    };

    void run();

    return () => {
      isActive = false;
    };
  }, [workspaceId, propertyId, unitFilters, unitReload]);

  const refreshAll = () => {
    setPropertyReload((token) => token + 1);
    setUnitReload((token) => token + 1);
  };

  const handlePropertyStatus = async (status: PropertyStatus) => {
    if (!workspaceId || !property) {
      return;
    }

    setActionError("");
    setActionMessage("");
    setIsUpdatingStatus(true);

    try {
      await updatePropertyStatusRequest(workspaceId, property.id, status);
      setActionMessage("Property status updated.");
      refreshAll();
    } catch (statusError) {
      setActionError(getErrorMessage(statusError));
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleArchiveProperty = async () => {
    if (!property) {
      return;
    }

    if (
      !window.confirm(
        "Archive this property? This is only allowed when no units are occupied or reserved.",
      )
    ) {
      return;
    }

    await handlePropertyStatus("ARCHIVED");
  };

  const handleListingUpdate = async () => {
    if (!workspaceId || !property) {
      return;
    }

    setActionError("");
    setActionMessage("");
    setIsUpdatingListing(true);

    try {
      await updatePropertyListingStatusRequest(
        workspaceId,
        property.id,
        listingDraft,
      );
      setActionMessage("Listing status updated.");
      refreshAll();
    } catch (listingError) {
      setActionError(getErrorMessage(listingError));
    } finally {
      setIsUpdatingListing(false);
    }
  };

  const handleCreateUnit = async (payload: UnitFormPayload) => {
    if (!workspaceId || !propertyId) {
      return;
    }

    const input: CreateUnitInput = {
      unitNumber: payload.unitNumber,
      unitType: payload.unitType,
      floor: payload.floor,
      bedrooms: payload.bedrooms,
      bathrooms: payload.bathrooms,
      area: payload.area,
      monthlyRent: payload.monthlyRent,
      securityDeposit: payload.securityDeposit,
      currency: payload.currency,
      amenities: payload.amenities,
      status: payload.status,
      description: payload.description ?? undefined,
    };

    setUnitFormError("");
    setIsSavingUnit(true);

    try {
      await createUnitRequest(workspaceId, propertyId, input);
      setShowCreateUnit(false);
      refreshAll();
    } catch (createError) {
      setUnitFormError(getErrorMessage(createError));
    } finally {
      setIsSavingUnit(false);
    }
  };

  const handleUpdateUnit = async (payload: UnitFormPayload) => {
    if (!workspaceId || !propertyId || !editingUnit) {
      return;
    }

    const input: UpdateUnitInput = {
      unitNumber: payload.unitNumber,
      unitType: payload.unitType,
      floor: payload.floor,
      bedrooms: payload.bedrooms,
      bathrooms: payload.bathrooms,
      area: payload.area,
      monthlyRent: payload.monthlyRent,
      securityDeposit: payload.securityDeposit,
      currency: payload.currency,
      amenities: payload.amenities,
      description: payload.description,
    };

    setUnitFormError("");
    setIsSavingUnit(true);

    try {
      await updateUnitRequest(
        workspaceId,
        propertyId,
        editingUnit.id,
        input,
      );
      setEditingUnit(null);
      refreshAll();
    } catch (updateError) {
      setUnitFormError(getErrorMessage(updateError));
    } finally {
      setIsSavingUnit(false);
    }
  };

  const handleUnitStatus = async (unit: Unit, status: UnitStatus) => {
    if (!workspaceId || !propertyId || unit.status === status) {
      return;
    }

    setActionError("");
    setActionMessage("");
    setUpdatingUnitId(unit.id);

    try {
      await updateUnitStatusRequest(
        workspaceId,
        propertyId,
        unit.id,
        status,
      );
      refreshAll();
    } catch (statusError) {
      setActionError(getErrorMessage(statusError));
      setUnitReload((token) => token + 1);
    } finally {
      setUpdatingUnitId("");
    }
  };

  const handleArchiveUnit = async (unit: Unit) => {
    if (!workspaceId || !propertyId) {
      return;
    }

    if (!window.confirm(`Archive unit ${unit.unitNumber}?`)) {
      return;
    }

    setActionError("");
    setActionMessage("");
    setUpdatingUnitId(unit.id);

    try {
      await archiveUnitRequest(workspaceId, propertyId, unit.id);
      if (editingUnit?.id === unit.id) {
        setEditingUnit(null);
      }
      refreshAll();
    } catch (archiveError) {
      setActionError(getErrorMessage(archiveError));
    } finally {
      setUpdatingUnitId("");
    }
  };

  const applyUnitFilters = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setUnitFilters({
      ...DEFAULT_UNIT_FILTERS,
      search: draftUnitSearch.trim() || undefined,
      status: draftUnitStatus || undefined,
      unitType: draftUnitType || undefined,
    });
  };

  const resetUnitFilters = () => {
    setDraftUnitSearch("");
    setDraftUnitStatus("");
    setDraftUnitType("");
    setUnitFilters({ ...DEFAULT_UNIT_FILTERS });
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
    <div style={{ maxWidth: 960, margin: "3rem auto", fontFamily: "system-ui" }}>
      <Link to={`/workspaces/${workspaceId}/properties`}>
        ← Back to properties
      </Link>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: "1rem",
        }}
      >
        <div>
          <h1 style={{ marginBottom: 4 }}>{property.name}</h1>
          <div style={{ display: "flex", gap: "0.4rem" }}>
            <PropertyStatusBadge status={property.status} />
            <ListingStatusBadge status={property.listingStatus} />
          </div>
        </div>
        <Can permission="property:update">
          <Link
            to={`/workspaces/${workspaceId}/properties/${property.id}/edit`}
            style={{
              padding: "0.5rem 1rem",
              border: "1px solid #333",
              borderRadius: 6,
              textDecoration: "none",
              color: "#111",
            }}
          >
            Edit property
          </Link>
        </Can>
      </div>

      <ul style={{ listStyle: "none", padding: 0, lineHeight: 1.8 }}>
        <li>
          <strong>Type:</strong> {property.propertyType ?? "OTHER"}
        </li>
        <li>
          <strong>Address:</strong> {formatAddress(property.address)}
        </li>
        <li>
          <strong>Owner user id:</strong> {property.ownerUserId ?? "Not set"}
        </li>
        <li>
          <strong>Created:</strong>{" "}
          {new Date(property.createdAt).toLocaleString()}
        </li>
      </ul>

      {property.description ? (
        <p style={{ color: "#333" }}>{property.description}</p>
      ) : null}

      {property.amenities.length > 0 ? (
        <p>
          <strong>Amenities:</strong> {property.amenities.join(", ")}
        </p>
      ) : null}

      {property.images.length > 0 ? (
        <p>
          <strong>Images:</strong>{" "}
          {property.images.map((image, index) => (
            <span key={`${image.url}-${index}`}>
              <a href={image.url} target="_blank" rel="noreferrer">
                {image.caption || image.url}
              </a>
              {index < property.images.length - 1 ? ", " : ""}
            </span>
          ))}
        </p>
      ) : null}

      {summary ? (
        <section style={{ marginTop: "2rem" }}>
          <h2>Unit summary</h2>
          <ul style={{ listStyle: "none", padding: 0, lineHeight: 1.8 }}>
            <li>
              <strong>Total units:</strong> {summary.totalUnits}
            </li>
            <li>
              <strong>Occupancy:</strong> {summary.occupancyRate}%
            </li>
            <li>
              <strong>By status:</strong>{" "}
              {Object.entries(summary.byStatus)
                .map(([status, count]) => `${status}: ${count}`)
                .join(" · ")}
            </li>
          </ul>
        </section>
      ) : null}

      <section style={{ marginTop: "2rem" }}>
        <h2>Property controls</h2>

        <Can permission="property:update">
          {property.status !== "ARCHIVED" ? (
            <button
              type="button"
              disabled={isUpdatingStatus}
              onClick={() =>
                handlePropertyStatus(
                  property.status === "ACTIVE" ? "INACTIVE" : "ACTIVE",
                )
              }
              style={{ padding: "0.4rem 0.9rem", marginRight: "0.5rem" }}
            >
              {property.status === "ACTIVE" ? "Deactivate" : "Activate"}
            </button>
          ) : (
            <p style={{ color: "#666" }}>Archived properties are read-only.</p>
          )}
        </Can>

        <Can permission="property:delete">
          {property.status !== "ARCHIVED" ? (
            <button
              type="button"
              disabled={isUpdatingStatus}
              onClick={handleArchiveProperty}
              style={{ padding: "0.4rem 0.9rem" }}
            >
              Archive property
            </button>
          ) : null}
        </Can>

        <Can permission="property:publish">
          <div style={{ marginTop: "1rem" }}>
            <label htmlFor="listing-status">Listing status</label>{" "}
            <select
              id="listing-status"
              value={listingDraft}
              onChange={(event) =>
                setListingDraft(
                  event.target.value as PropertyListingStatus,
                )
              }
              style={{ padding: "0.35rem" }}
            >
              {LISTING_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>{" "}
            <button
              type="button"
              disabled={
                isUpdatingListing || listingDraft === property.listingStatus
              }
              onClick={handleListingUpdate}
              style={{ padding: "0.4rem 0.9rem" }}
            >
              Update listing
            </button>
          </div>
        </Can>

        {actionError ? (
          <p style={{ color: "crimson" }}>{actionError}</p>
        ) : null}
        {actionMessage ? (
          <p style={{ color: "green" }}>{actionMessage}</p>
        ) : null}
      </section>

      <section style={{ marginTop: "2rem" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <h2>Units</h2>
          <Can permission="unit:create">
            <button
              type="button"
              onClick={() => {
                setShowCreateUnit((current) => !current);
                setEditingUnit(null);
                setUnitFormError("");
              }}
              style={{ padding: "0.4rem 0.9rem" }}
            >
              {showCreateUnit ? "Close form" : "Add unit"}
            </button>
          </Can>
        </div>

        <Can permission="unit:create">
          {showCreateUnit ? (
            <div
              style={{
                border: "1px solid #ddd",
                borderRadius: 8,
                padding: "1rem",
                marginBottom: "1rem",
              }}
            >
              <h3 style={{ marginTop: 0 }}>New unit</h3>
              <UnitForm
                mode="create"
                submitLabel="Create unit"
                isSubmitting={isSavingUnit}
                error={unitFormError}
                onSubmit={handleCreateUnit}
                onCancel={() => setShowCreateUnit(false)}
              />
            </div>
          ) : null}
        </Can>

        <Can permission="unit:update">
          {editingUnit ? (
            <div
              style={{
                border: "1px solid #ddd",
                borderRadius: 8,
                padding: "1rem",
                marginBottom: "1rem",
              }}
            >
              <h3 style={{ marginTop: 0 }}>
                Edit unit {editingUnit.unitNumber}
              </h3>
              <UnitForm
                mode="edit"
                initialValues={editingUnit}
                submitLabel="Save unit"
                isSubmitting={isSavingUnit}
                error={unitFormError}
                onSubmit={handleUpdateUnit}
                onCancel={() => {
                  setEditingUnit(null);
                  setUnitFormError("");
                }}
              />
            </div>
          ) : null}
        </Can>

        <form
          onSubmit={applyUnitFilters}
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "0.5rem",
            alignItems: "flex-end",
            marginBottom: "1rem",
          }}
        >
          <div>
            <label htmlFor="unit-search">Search</label>
            <br />
            <input
              id="unit-search"
              type="text"
              value={draftUnitSearch}
              onChange={(event) => setDraftUnitSearch(event.target.value)}
              placeholder="Unit number"
              style={{ padding: "0.4rem" }}
            />
          </div>

          <div>
            <label htmlFor="unit-status-filter">Status</label>
            <br />
            <select
              id="unit-status-filter"
              value={draftUnitStatus}
              onChange={(event) =>
                setDraftUnitStatus(event.target.value as "" | UnitStatus)
              }
              style={{ padding: "0.4rem" }}
            >
              <option value="">Any status</option>
              {UNIT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="unit-type-filter">Type</label>
            <br />
            <select
              id="unit-type-filter"
              value={draftUnitType}
              onChange={(event) =>
                setDraftUnitType(event.target.value as "" | UnitType)
              }
              style={{ padding: "0.4rem" }}
            >
              <option value="">Any type</option>
              {UNIT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <button type="submit" style={{ padding: "0.45rem 1rem" }}>
            Apply
          </button>
          <button
            type="button"
            onClick={resetUnitFilters}
            style={{ padding: "0.45rem 1rem" }}
          >
            Reset
          </button>
        </form>

        {unitsError ? <p style={{ color: "crimson" }}>{unitsError}</p> : null}
        {unitsLoading ? <p>Loading units...</p> : null}

        {!unitsLoading && !unitsError && units.length === 0 ? (
          <p style={{ color: "#666" }}>No units match these filters.</p>
        ) : null}

        {units.length > 0 ? (
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ textAlign: "left", borderBottom: "1px solid #ccc" }}>
                <th style={{ padding: "0.5rem" }}>Unit</th>
                <th style={{ padding: "0.5rem" }}>Type</th>
                <th style={{ padding: "0.5rem" }}>Rent</th>
                <th style={{ padding: "0.5rem" }}>Status</th>
                <th style={{ padding: "0.5rem" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {units.map((unit) => (
                <tr key={unit.id} style={{ borderBottom: "1px solid #eee" }}>
                  <td style={{ padding: "0.5rem" }}>
                    <strong>{unit.unitNumber}</strong>
                  </td>
                  <td style={{ padding: "0.5rem" }}>{unit.unitType}</td>
                  <td style={{ padding: "0.5rem" }}>
                    {formatMoney(unit.monthlyRent, unit.currency)}
                  </td>
                  <td style={{ padding: "0.5rem" }}>
                    <UnitStatusBadge status={unit.status} />
                  </td>
                  <td style={{ padding: "0.5rem" }}>
                    <Can permission="unit:update">
                      <select
                        value={unit.status}
                        disabled={updatingUnitId === unit.id}
                        onChange={(event) =>
                          handleUnitStatus(
                            unit,
                            event.target.value as UnitStatus,
                          )
                        }
                        style={{ padding: "0.3rem", marginRight: "0.4rem" }}
                      >
                        {UNIT_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingUnit(unit);
                          setShowCreateUnit(false);
                          setUnitFormError("");
                        }}
                        style={{ padding: "0.3rem 0.7rem", marginRight: "0.4rem" }}
                      >
                        Edit
                      </button>
                    </Can>
                    <Can permission="unit:delete">
                      <button
                        type="button"
                        disabled={updatingUnitId === unit.id}
                        onClick={() => handleArchiveUnit(unit)}
                        style={{ padding: "0.3rem 0.7rem" }}
                      >
                        Archive
                      </button>
                    </Can>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}

        {unitPagination && unitPagination.totalPages > 1 ? (
          <div
            style={{
              display: "flex",
              gap: "0.5rem",
              alignItems: "center",
              justifyContent: "center",
              marginTop: "1rem",
            }}
          >
            <button
              type="button"
              disabled={!unitPagination.hasPreviousPage}
              onClick={() =>
                setUnitFilters((current) => ({
                  ...current,
                  page: unitPagination.page - 1,
                }))
              }
            >
              Previous
            </button>
            <span>
              Page {unitPagination.page} of {unitPagination.totalPages} (
              {unitPagination.total} total)
            </span>
            <button
              type="button"
              disabled={!unitPagination.hasNextPage}
              onClick={() =>
                setUnitFilters((current) => ({
                  ...current,
                  page: unitPagination.page + 1,
                }))
              }
            >
              Next
            </button>
          </div>
        ) : null}
      </section>
    </div>
  );
}

export default PropertyDetailsPage;
