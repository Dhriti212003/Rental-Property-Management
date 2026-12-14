import {
  ArrowRight,
  Building2,
  MapPin,
  Plus,
  RotateCcw,
  Search,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";

import { Can } from "../components/Can";
import {
  ListingStatusBadge,
  PropertyStatusBadge,
} from "../components/properties/PropertyStatusBadge";
import { Alert } from "../components/ui/Alert";
import { Button } from "../components/ui/Button";
import { getButtonClassName } from "../components/ui/buttonStyles";
import { EmptyState } from "../components/ui/EmptyState";
import { Field } from "../components/ui/Field";
import { Input, Select } from "../components/ui/inputs";
import { LoadingState } from "../components/ui/LoadingState";
import { PageHeader } from "../components/ui/PageHeader";
import { Pagination } from "../components/ui/Pagination";
import { listPropertiesRequest } from "../services/properties";
import { formatEnum } from "../utils/format";
import { getErrorMessage } from "../utils/getErrorMessage";
import type { PaginationMeta } from "../types/pagination";
import type {
  ListPropertyParams,
  Property,
  PropertyAddress,
  PropertyListingStatus,
  PropertyStatus,
  PropertyType,
} from "../types/property";

const PROPERTY_STATUSES: PropertyStatus[] = [
  "ACTIVE",
  "INACTIVE",
  "ARCHIVED",
];

const PROPERTY_LISTING_STATUSES: PropertyListingStatus[] = [
  "DRAFT",
  "UNLISTED",
  "PUBLISHED",
  "ARCHIVED",
];

const PROPERTY_TYPES: PropertyType[] = [
  "APARTMENT",
  "HOUSE",
  "VILLA",
  "COMMERCIAL",
  "OFFICE",
  "PG",
  "OTHER",
];

const DEFAULT_FILTERS: ListPropertyParams = {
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

function PropertiesPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();

  const [properties, setProperties] = useState<Property[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [filters, setFilters] = useState<ListPropertyParams>(DEFAULT_FILTERS);
  const [draftSearch, setDraftSearch] = useState("");
  const [draftStatus, setDraftStatus] = useState<"" | PropertyStatus>("");
  const [draftType, setDraftType] = useState<"" | PropertyType>("");
  const [draftListing, setDraftListing] = useState<
    "" | PropertyListingStatus
  >("");
  const [draftSort, setDraftSort] = useState<
    NonNullable<ListPropertyParams["sort"]>
  >("createdAt");
  const [draftOrder, setDraftOrder] = useState<"asc" | "desc">("desc");

  useEffect(() => {
    if (!workspaceId) {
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
        const data = await listPropertiesRequest(workspaceId, filters);

        if (!isActive) {
          return;
        }

        setProperties(data.properties);
        setPagination(data.pagination);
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
  }, [workspaceId, filters]);

  const applyFilters = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setFilters({
      ...DEFAULT_FILTERS,
      search: draftSearch.trim() || undefined,
      status: draftStatus || undefined,
      propertyType: draftType || undefined,
      listingStatus: draftListing || undefined,
      sort: draftSort,
      order: draftOrder,
    });
  };

  const resetFilters = () => {
    setDraftSearch("");
    setDraftStatus("");
    setDraftType("");
    setDraftListing("");
    setDraftSort("createdAt");
    setDraftOrder("desc");
    setFilters({ ...DEFAULT_FILTERS });
  };

  const goToPage = (page: number) => {
    setFilters((current) => ({ ...current, page }));
  };

  const hasActiveFilters = Boolean(
    filters.search ||
      filters.status ||
      filters.propertyType ||
      filters.listingStatus ||
      filters.sort !== "createdAt" ||
      filters.order !== "desc",
  );

  return (
    <div>
      <PageHeader
        eyebrow="Inventory"
        title="Properties"
        description="Browse every property in this workspace, filter the portfolio, and open a property to manage its units."
        breadcrumbs={[
          { label: "Workspaces", to: "/workspaces" },
          { label: "Workspace", to: `/workspaces/${workspaceId}` },
          { label: "Properties" },
        ]}
        actions={
          <Can permission="property:create">
            <Link
              to={`/workspaces/${workspaceId}/properties/new`}
              className={getButtonClassName()}
            >
              <Plus size={16} aria-hidden="true" />
              Add property
            </Link>
          </Can>
        }
      />

      <form className="ui-toolbar property-filters" onSubmit={applyFilters}>
        <div className="ui-field property-filters__search">
          <label className="ui-field__label" htmlFor="property-search">
            Search
          </label>
          <div className="ui-search">
            <Search size={16} aria-hidden="true" />
            <Input
              id="property-search"
              type="text"
              value={draftSearch}
              onChange={(event) => setDraftSearch(event.target.value)}
              placeholder="Name, street, or city"
            />
          </div>
        </div>

        <Field htmlFor="property-status-filter" label="Status">
          <Select
            id="property-status-filter"
            value={draftStatus}
            onChange={(event) =>
              setDraftStatus(event.target.value as "" | PropertyStatus)
            }
          >
            <option value="">Live (non-archived)</option>
            {PROPERTY_STATUSES.map((status) => (
              <option key={status} value={status}>
                {formatEnum(status)}
              </option>
            ))}
          </Select>
        </Field>

        <Field htmlFor="property-type-filter" label="Type">
          <Select
            id="property-type-filter"
            value={draftType}
            onChange={(event) =>
              setDraftType(event.target.value as "" | PropertyType)
            }
          >
            <option value="">Any type</option>
            {PROPERTY_TYPES.map((type) => (
              <option key={type} value={type}>
                {formatEnum(type)}
              </option>
            ))}
          </Select>
        </Field>

        <Field htmlFor="property-listing-filter" label="Listing">
          <Select
            id="property-listing-filter"
            value={draftListing}
            onChange={(event) =>
              setDraftListing(
                event.target.value as "" | PropertyListingStatus,
              )
            }
          >
            <option value="">Any listing status</option>
            {PROPERTY_LISTING_STATUSES.map((status) => (
              <option key={status} value={status}>
                {formatEnum(status)}
              </option>
            ))}
          </Select>
        </Field>

        <Field htmlFor="property-sort" label="Sort by">
          <Select
            id="property-sort"
            value={draftSort}
            onChange={(event) =>
              setDraftSort(
                event.target.value as NonNullable<ListPropertyParams["sort"]>,
              )
            }
          >
            <option value="createdAt">Created</option>
            <option value="updatedAt">Updated</option>
            <option value="name">Name</option>
          </Select>
        </Field>

        <Field htmlFor="property-order" label="Order">
          <Select
            id="property-order"
            value={draftOrder}
            onChange={(event) =>
              setDraftOrder(event.target.value as "asc" | "desc")
            }
          >
            <option value="desc">Descending</option>
            <option value="asc">Ascending</option>
          </Select>
        </Field>

        <div className="ui-toolbar__actions">
          <Button type="submit">Apply filters</Button>
          <Button
            type="button"
            variant="outline"
            onClick={resetFilters}
            icon={<RotateCcw size={15} aria-hidden="true" />}
          >
            Reset
          </Button>
        </div>
      </form>

      {error ? (
        <div className="u-mb-4">
          <Alert tone="danger" title="Could not load properties">
            {error}
          </Alert>
        </div>
      ) : null}

      {isLoading ? (
        <LoadingState label="Loading properties..." />
      ) : !error && properties.length === 0 ? (
        <EmptyState
          icon={Building2}
          title={hasActiveFilters ? "No matching properties" : "No properties yet"}
          description={
            hasActiveFilters
              ? "Try widening your filters or clearing the search."
              : "Add your first property to start tracking units, rent, and occupancy."
          }
          action={
            hasActiveFilters ? (
              <Button variant="soft" onClick={resetFilters}>
                Clear filters
              </Button>
            ) : (
              <Can permission="property:create">
                <Link
                  to={`/workspaces/${workspaceId}/properties/new`}
                  className={getButtonClassName({ variant: "soft" })}
                >
                  <Plus size={16} aria-hidden="true" />
                  Add property
                </Link>
              </Can>
            )
          }
        />
      ) : (
        <div className="property-grid">
          {properties.map((property) => (
            <article className="property-card" key={property.id}>
              <Link
                to={`/workspaces/${workspaceId}/properties/${property.id}`}
                className="property-card__link"
              >
                <div className="property-card__top">
                  <span className="property-card__icon">
                    <Building2 size={20} aria-hidden="true" />
                  </span>
                  <div className="property-card__badges">
                    <PropertyStatusBadge status={property.status} />
                    <ListingStatusBadge status={property.listingStatus} />
                  </div>
                </div>
                <h2 className="property-card__name">{property.name}</h2>
                <p className="property-card__address">
                  <MapPin size={14} aria-hidden="true" />
                  <span>{formatAddress(property.address)}</span>
                </p>
                <div className="property-card__footer">
                  <span>
                    {property.unitCount ?? 0} unit
                    {(property.unitCount ?? 0) === 1 ? "" : "s"} ·{" "}
                    {property.propertyType
                      ? property.propertyType.toLowerCase()
                      : "other"}
                  </span>
                  <span className="property-card__view">
                    View
                    <ArrowRight size={14} aria-hidden="true" />
                  </span>
                </div>
              </Link>
            </article>
          ))}
        </div>
      )}

      {pagination ? (
        <Pagination
          pagination={pagination}
          onPageChange={goToPage}
          itemLabel="properties"
        />
      ) : null}
    </div>
  );
}

export default PropertiesPage;
