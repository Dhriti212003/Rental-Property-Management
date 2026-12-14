import {
  Archive,
  ArrowLeft,
  Building2,
  CalendarDays,
  Home,
  Image as ImageIcon,
  Layers,
  MapPin,
  Pencil,
  Percent,
  Plus,
  RotateCcw,
  Search,
  Tag,
  UserRound,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";

import { Can } from "../components/Can";
import {
  ListingStatusBadge,
  PropertyStatusBadge,
} from "../components/properties/PropertyStatusBadge";
import { UnitForm } from "../components/units/UnitForm";
import { UnitStatusBadge } from "../components/units/UnitStatusBadge";
import { Alert } from "../components/ui/Alert";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { getButtonClassName } from "../components/ui/buttonStyles";
import {
  Card,
  CardBody,
  CardHeader,
} from "../components/ui/Card";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { EmptyState } from "../components/ui/EmptyState";
import { Field } from "../components/ui/Field";
import { Input, Select } from "../components/ui/inputs";
import { LoadingState } from "../components/ui/LoadingState";
import { PageHeader } from "../components/ui/PageHeader";
import { Pagination } from "../components/ui/Pagination";
import { useToast } from "../components/ui/toast-context";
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
import {
  formatDate,
  formatDateTime,
  formatEnum,
} from "../utils/format";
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
  const { showToast } = useToast();

  const [property, setProperty] = useState<Property | null>(null);
  const [summary, setSummary] = useState<PropertySummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [propertyReload, setPropertyReload] = useState(0);

  const [actionError, setActionError] = useState("");
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [listingDraft, setListingDraft] =
    useState<PropertyListingStatus>("UNLISTED");
  const [isUpdatingListing, setIsUpdatingListing] = useState(false);
  const [showArchiveProperty, setShowArchiveProperty] = useState(false);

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
  const [unitToArchive, setUnitToArchive] = useState<Unit | null>(null);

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
    setIsUpdatingStatus(true);

    try {
      await updatePropertyStatusRequest(workspaceId, property.id, status);
      showToast(`Property status changed to ${status.toLowerCase()}.`, "success");
      refreshAll();
    } catch (statusError) {
      setActionError(getErrorMessage(statusError));
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleArchiveProperty = async () => {
    setShowArchiveProperty(false);
    await handlePropertyStatus("ARCHIVED");
  };

  const handleListingUpdate = async () => {
    if (!workspaceId || !property) {
      return;
    }

    setActionError("");
    setIsUpdatingListing(true);

    try {
      await updatePropertyListingStatusRequest(
        workspaceId,
        property.id,
        listingDraft,
      );
      showToast("Listing status updated.", "success");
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
      showToast("Unit created.", "success");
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
      showToast("Unit updated.", "success");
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
    setUpdatingUnitId(unit.id);

    try {
      await updateUnitStatusRequest(
        workspaceId,
        propertyId,
        unit.id,
        status,
      );
      showToast(`Unit ${unit.unitNumber} is now ${status.toLowerCase()}.`, "success");
      refreshAll();
    } catch (statusError) {
      setActionError(getErrorMessage(statusError));
      setUnitReload((token) => token + 1);
    } finally {
      setUpdatingUnitId("");
    }
  };

  const handleArchiveUnit = async () => {
    if (!workspaceId || !propertyId || !unitToArchive) {
      return;
    }

    const unit = unitToArchive;
    setActionError("");
    setUpdatingUnitId(unit.id);

    try {
      await archiveUnitRequest(workspaceId, propertyId, unit.id);
      if (editingUnit?.id === unit.id) {
        setEditingUnit(null);
      }
      showToast(`Unit ${unit.unitNumber} archived.`, "success");
      refreshAll();
    } catch (archiveError) {
      setActionError(getErrorMessage(archiveError));
    } finally {
      setUpdatingUnitId("");
      setUnitToArchive(null);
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
    return <LoadingState label="Loading property..." />;
  }

  if (error) {
    return (
      <div>
        <PageHeader
          title="Property unavailable"
          description="The property details could not be loaded."
          breadcrumbs={[
            { label: "Workspaces", to: "/workspaces" },
            { label: "Workspace", to: `/workspaces/${workspaceId}` },
            {
              label: "Properties",
              to: `/workspaces/${workspaceId}/properties`,
            },
            { label: "Property" },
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

  const availableUnits = summary?.byStatus.AVAILABLE ?? 0;
  const occupiedUnits = summary?.byStatus.OCCUPIED ?? 0;
  const hasUnitFilters = Boolean(
    unitFilters.search || unitFilters.status || unitFilters.unitType,
  );

  return (
    <div>
      <PageHeader
        eyebrow={formatEnum(property.propertyType ?? "OTHER")}
        title={property.name}
        titleMeta={
          <>
            <PropertyStatusBadge status={property.status} />
            <ListingStatusBadge status={property.listingStatus} />
          </>
        }
        description={formatAddress(property.address)}
        breadcrumbs={[
          { label: "Workspaces", to: "/workspaces" },
          { label: "Workspace", to: `/workspaces/${workspaceId}` },
          {
            label: "Properties",
            to: `/workspaces/${workspaceId}/properties`,
          },
          { label: property.name },
        ]}
        actions={
          <>
            <Link
              to={`/workspaces/${workspaceId}/properties`}
              className={getButtonClassName({ variant: "outline" })}
            >
              <ArrowLeft size={15} aria-hidden="true" />
              Back to properties
            </Link>
            <Can permission="property:update">
              <Link
                to={`/workspaces/${workspaceId}/properties/${property.id}/edit`}
                className={getButtonClassName()}
              >
                <Pencil size={15} aria-hidden="true" />
                Edit property
              </Link>
            </Can>
          </>
        }
      />

      <section className="property-hero">
        <span className="property-hero__icon">
          <Building2 size={26} aria-hidden="true" />
        </span>
        <div className="property-hero__content">
          <p className="property-hero__address">
            <MapPin size={15} aria-hidden="true" />
            <span>{formatAddress(property.address)}</span>
          </p>
          {property.description ? (
            <p className="property-hero__description">{property.description}</p>
          ) : (
            <p className="property-hero__description text-muted">
              No description has been added for this property yet.
            </p>
          )}
          <div className="property-hero__meta">
            <span>
              <CalendarDays size={14} aria-hidden="true" />
              Created {formatDate(property.createdAt)}
            </span>
            <span>
              <Tag size={14} aria-hidden="true" />
              {formatEnum(property.propertyType ?? "OTHER")}
            </span>
            <span>
              <UserRound size={14} aria-hidden="true" />
              {property.ownerUserId
                ? "Owner assignment on file"
                : "No owner assigned"}
            </span>
          </div>
        </div>
      </section>

      {summary ? (
        <div className="ui-section">
          <div className="ui-stat-grid">
            <div className="ui-stat-card">
              <div className="ui-stat-card__label">
                <Layers size={14} aria-hidden="true" />
                Total units
              </div>
              <p className="ui-stat-card__value">{summary.totalUnits}</p>
              <p className="ui-stat-card__meta">Units in this property</p>
            </div>
            <div className="ui-stat-card">
              <div className="ui-stat-card__label">
                <Percent size={14} aria-hidden="true" />
                Occupancy
              </div>
              <p className="ui-stat-card__value">{summary.occupancyRate}%</p>
              <p className="ui-stat-card__meta">Currently occupied</p>
            </div>
            <div className="ui-stat-card">
              <div className="ui-stat-card__label">
                <Home size={14} aria-hidden="true" />
                Available
              </div>
              <p className="ui-stat-card__value">{availableUnits}</p>
              <p className="ui-stat-card__meta">Ready to rent</p>
            </div>
            <div className="ui-stat-card">
              <div className="ui-stat-card__label">
                <Building2 size={14} aria-hidden="true" />
                Occupied
              </div>
              <p className="ui-stat-card__value">{occupiedUnits}</p>
              <p className="ui-stat-card__meta">With active residents</p>
            </div>
          </div>
        </div>
      ) : null}

      <div className="property-detail-grid">
        <div className="detail-stack">
          <Card>
            <CardHeader
              title="Property information"
              description="Address, ownership, and record details."
            />
            <CardBody>
              <dl className="info-list">
                <div className="info-list__row">
                  <dt>Type</dt>
                  <dd>{formatEnum(property.propertyType ?? "OTHER")}</dd>
                </div>
                <div className="info-list__row">
                  <dt>Address</dt>
                  <dd>{formatAddress(property.address)}</dd>
                </div>
                <div className="info-list__row">
                  <dt>Owner</dt>
                  <dd>
                    {property.ownerUserId
                      ? "Assigned to a workspace member"
                      : "Unassigned"}
                  </dd>
                </div>
                <div className="info-list__row">
                  <dt>Status</dt>
                  <dd>
                    <PropertyStatusBadge status={property.status} />
                  </dd>
                </div>
                <div className="info-list__row">
                  <dt>Listing</dt>
                  <dd>
                    <ListingStatusBadge status={property.listingStatus} />
                  </dd>
                </div>
                <div className="info-list__row">
                  <dt>Created</dt>
                  <dd>{formatDateTime(property.createdAt)}</dd>
                </div>
                <div className="info-list__row">
                  <dt>Last updated</dt>
                  <dd>{formatDateTime(property.updatedAt)}</dd>
                </div>
              </dl>
            </CardBody>
          </Card>

          {property.amenities.length > 0 ? (
            <Card>
              <CardHeader
                title="Amenities"
                description="Features available at this property."
              />
              <CardBody>
                <ul className="chip-list">
                  {property.amenities.map((amenity) => (
                    <li key={amenity}>{amenity}</li>
                  ))}
                </ul>
              </CardBody>
            </Card>
          ) : null}

          {property.images.length > 0 ? (
            <Card>
              <CardHeader
                title="Media"
                description="Reference images linked to this property."
              />
              <CardBody>
                <ul className="image-link-list">
                  {property.images.map((image, index) => (
                    <li key={`${image.url}-${index}`}>
                      <a href={image.url} target="_blank" rel="noreferrer">
                        <ImageIcon size={15} aria-hidden="true" />
                        {image.caption || image.url}
                      </a>
                    </li>
                  ))}
                </ul>
              </CardBody>
            </Card>
          ) : null}
        </div>

        <div className="detail-stack">
          <Card>
            <CardHeader
              title="Property controls"
              description="Change lifecycle and publication state."
            />
            <CardBody>
              <div className="property-controls">
                <Can permission="property:update">
                  <div className="control-group">
                    <p className="control-group__label">Lifecycle</p>
                    {property.status !== "ARCHIVED" ? (
                      <div className="control-group__actions">
                        <Button
                          type="button"
                          variant="outline"
                          disabled={isUpdatingStatus}
                          onClick={() =>
                            handlePropertyStatus(
                              property.status === "ACTIVE"
                                ? "INACTIVE"
                                : "ACTIVE",
                            )
                          }
                        >
                          {property.status === "ACTIVE"
                            ? "Deactivate"
                            : "Activate"}
                        </Button>
                      </div>
                    ) : (
                      <p className="text-muted text-sm u-m-0">
                        Archived properties are read-only.
                      </p>
                    )}
                  </div>
                </Can>

                <Can permission="property:delete">
                  {property.status !== "ARCHIVED" ? (
                    <div className="control-group">
                      <p className="control-group__label">Danger zone</p>
                      <div className="control-group__actions">
                        <Button
                          type="button"
                          variant="danger"
                          disabled={isUpdatingStatus}
                          onClick={() => setShowArchiveProperty(true)}
                          icon={<Archive size={15} aria-hidden="true" />}
                        >
                          Archive property
                        </Button>
                      </div>
                    </div>
                  ) : null}
                </Can>

                <Can permission="property:publish">
                  <div className="control-group">
                    <p className="control-group__label">Listing status</p>
                    <div className="listing-controls">
                      <Field htmlFor="listing-status" label="Visibility">
                        <Select
                          id="listing-status"
                          value={listingDraft}
                          onChange={(event) =>
                            setListingDraft(
                              event.target.value as PropertyListingStatus,
                            )
                          }
                        >
                          {LISTING_OPTIONS.map((option) => (
                            <option key={option} value={option}>
                              {formatEnum(option)}
                            </option>
                          ))}
                        </Select>
                      </Field>
                      <Button
                        type="button"
                        variant="secondary"
                        disabled={
                          isUpdatingListing ||
                          listingDraft === property.listingStatus
                        }
                        onClick={handleListingUpdate}
                        isLoading={isUpdatingListing}
                        loadingLabel="Updating..."
                      >
                        Update listing
                      </Button>
                    </div>
                  </div>
                </Can>

                {actionError ? <Alert tone="danger">{actionError}</Alert> : null}
              </div>
            </CardBody>
          </Card>

          {summary ? (
            <Card soft>
              <CardBody>
                <div className="ui-stack ui-stack--sm">
                  <div className="ui-inline">
                    <Badge tone="neutral">
                      {summary.totalUnits} units
                    </Badge>
                    <Badge tone="brand">
                      {summary.occupancyRate}% occupied
                    </Badge>
                  </div>
                  <p className="text-muted text-sm u-m-0">
                    Unit counts update as units are added, archived, or change
                    status.
                  </p>
                </div>
              </CardBody>
            </Card>
          ) : null}
        </div>
      </div>

      <section className="units-section">
        <div className="units-header">
          <div>
            <h2 className="units-header__title">Units</h2>
            <p className="units-header__description">
              Manage individual units, rent, and availability for this property.
            </p>
          </div>
          <Can permission="unit:create">
            <Button
              type="button"
              variant={showCreateUnit ? "outline" : "primary"}
              onClick={() => {
                setShowCreateUnit((current) => !current);
                setEditingUnit(null);
                setUnitFormError("");
              }}
              icon={<Plus size={15} aria-hidden="true" />}
            >
              {showCreateUnit ? "Close form" : "Add unit"}
            </Button>
          </Can>
        </div>

        <Can permission="unit:create">
          {showCreateUnit ? (
            <div className="unit-form-panel">
              <div className="unit-form-panel__header">
                <h3 className="unit-form-panel__title">New unit</h3>
              </div>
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
            <div className="unit-form-panel">
              <div className="unit-form-panel__header">
                <h3 className="unit-form-panel__title">
                  Edit unit {editingUnit.unitNumber}
                </h3>
              </div>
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

        <form className="ui-toolbar" onSubmit={applyUnitFilters}>
          <div className="ui-field property-filters__search">
            <label className="ui-field__label" htmlFor="unit-search">
              Search
            </label>
            <div className="ui-search">
              <Search size={16} aria-hidden="true" />
              <Input
                id="unit-search"
                type="text"
                value={draftUnitSearch}
                onChange={(event) => setDraftUnitSearch(event.target.value)}
                placeholder="Unit number"
              />
            </div>
          </div>

          <Field htmlFor="unit-status-filter" label="Status">
            <Select
              id="unit-status-filter"
              value={draftUnitStatus}
              onChange={(event) =>
                setDraftUnitStatus(event.target.value as "" | UnitStatus)
              }
            >
              <option value="">Any status</option>
            {UNIT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {formatEnum(status)}
              </option>
            ))}
            </Select>
          </Field>

          <Field htmlFor="unit-type-filter" label="Type">
            <Select
              id="unit-type-filter"
              value={draftUnitType}
              onChange={(event) =>
                setDraftUnitType(event.target.value as "" | UnitType)
              }
            >
              <option value="">Any type</option>
            {UNIT_TYPES.map((type) => (
              <option key={type} value={type}>
                {formatEnum(type)}
              </option>
            ))}
            </Select>
          </Field>

          <div className="ui-toolbar__actions">
            <Button type="submit">Apply</Button>
            <Button
              type="button"
              variant="outline"
              onClick={resetUnitFilters}
              icon={<RotateCcw size={15} aria-hidden="true" />}
            >
              Reset
            </Button>
          </div>
        </form>

        {unitsError ? (
          <div className="u-mb-4">
            <Alert tone="danger" title="Could not load units">
              {unitsError}
            </Alert>
          </div>
        ) : null}

        {unitsLoading ? (
          <LoadingState label="Loading units..." />
        ) : !unitsError && units.length === 0 ? (
          <EmptyState
            icon={Home}
            title={hasUnitFilters ? "No matching units" : "No units yet"}
            description={
              hasUnitFilters
                ? "Try clearing the search or changing the filters."
                : "Add the first unit to start tracking rent and availability."
            }
            action={
              hasUnitFilters ? (
                <Button variant="soft" onClick={resetUnitFilters}>
                  Clear filters
                </Button>
              ) : (
                <Can permission="unit:create">
                  <Button
                    variant="soft"
                    onClick={() => setShowCreateUnit(true)}
                    icon={<Plus size={15} aria-hidden="true" />}
                  >
                    Add unit
                  </Button>
                </Can>
              )
            }
          />
        ) : units.length > 0 ? (
          <div className="ui-table-wrapper">
            <table className="ui-table">
              <thead>
                <tr>
                  <th>Unit</th>
                  <th>Type</th>
                  <th>Rent</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {units.map((unit) => (
                  <tr key={unit.id}>
                    <td>
                      <span className="ui-table__primary">
                        {unit.unitNumber}
                      </span>
                      <span className="ui-table__secondary">
                        {unit.floor === null ? "No floor" : `Floor ${unit.floor}`}{" "}
                        · {unit.bedrooms} bed · {unit.bathrooms} bath
                      </span>
                    </td>
                    <td>{formatEnum(unit.unitType)}</td>
                    <td>
                      <span className="unit-price">
                        {formatMoney(unit.monthlyRent, unit.currency)}
                      </span>
                    </td>
                    <td>
                      <UnitStatusBadge status={unit.status} />
                    </td>
                    <td>
                      <Can
                        permission={["unit:update", "unit:delete"]}
                        mode="any"
                        fallback={<span className="text-muted">—</span>}
                      >
                        <div className="unit-table-actions">
                          <Can permission="unit:update">
                            <Select
                              aria-label={`Change status for unit ${unit.unitNumber}`}
                              value={unit.status}
                              disabled={updatingUnitId === unit.id}
                              onChange={(event) =>
                                handleUnitStatus(
                                  unit,
                                  event.target.value as UnitStatus,
                                )
                              }
                            >
                              {UNIT_STATUSES.map((status) => (
                                <option key={status} value={status}>
                                  {formatEnum(status)}
                                </option>
                              ))}
                            </Select>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setEditingUnit(unit);
                                setShowCreateUnit(false);
                                setUnitFormError("");
                              }}
                            >
                              Edit
                            </Button>
                          </Can>
                          <Can permission="unit:delete">
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              disabled={updatingUnitId === unit.id}
                              onClick={() => setUnitToArchive(unit)}
                              icon={<Archive size={14} aria-hidden="true" />}
                            >
                              Archive
                            </Button>
                          </Can>
                        </div>
                      </Can>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        {unitPagination ? (
          <Pagination
            pagination={unitPagination}
            onPageChange={(page) =>
              setUnitFilters((current) => ({ ...current, page }))
            }
            itemLabel="units"
          />
        ) : null}
      </section>

      <ConfirmDialog
        isOpen={showArchiveProperty}
        title="Archive this property?"
        description="Archiving is only allowed when no units are occupied or reserved. Archived properties become read-only."
        confirmLabel="Archive property"
        isConfirming={isUpdatingStatus}
        onConfirm={handleArchiveProperty}
        onCancel={() => setShowArchiveProperty(false)}
      />

      <ConfirmDialog
        isOpen={Boolean(unitToArchive)}
        title={`Archive unit ${unitToArchive?.unitNumber ?? ""}?`}
        description="The unit will be archived and removed from active unit management."
        confirmLabel="Archive unit"
        isConfirming={Boolean(
          unitToArchive && updatingUnitId === unitToArchive.id,
        )}
        onConfirm={handleArchiveUnit}
        onCancel={() => setUnitToArchive(null)}
      />
    </div>
  );
}

export default PropertyDetailsPage;
