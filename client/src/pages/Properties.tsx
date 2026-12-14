import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";

import { Can } from "../components/Can";
import {
  ListingStatusBadge,
  PropertyStatusBadge,
} from "../components/properties/PropertyStatusBadge";
import { listPropertiesRequest } from "../services/properties";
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

const fieldStyle = { padding: "0.4rem" };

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

  return (
    <div style={{ maxWidth: 960, margin: "3rem auto", fontFamily: "system-ui" }}>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <div>
          <Link to={`/workspaces/${workspaceId}`}>← Back to workspace</Link>
          <h1 style={{ marginBottom: 0 }}>Properties</h1>
        </div>
        <Can permission="property:create">
          <Link
            to={`/workspaces/${workspaceId}/properties/new`}
            style={{
              alignSelf: "center",
              padding: "0.5rem 1rem",
              border: "1px solid #333",
              borderRadius: 6,
              textDecoration: "none",
              color: "#111",
            }}
          >
            Add property
          </Link>
        </Can>
      </div>

      <form
        onSubmit={applyFilters}
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.5rem",
          alignItems: "flex-end",
          margin: "1.5rem 0",
        }}
      >
        <div>
          <label htmlFor="property-search">Search</label>
          <br />
          <input
            id="property-search"
            type="text"
            value={draftSearch}
            onChange={(event) => setDraftSearch(event.target.value)}
            placeholder="Name, street, or city"
            style={fieldStyle}
          />
        </div>

        <div>
          <label htmlFor="property-status-filter">Status</label>
          <br />
          <select
            id="property-status-filter"
            value={draftStatus}
            onChange={(event) =>
              setDraftStatus(event.target.value as "" | PropertyStatus)
            }
            style={fieldStyle}
          >
            <option value="">Live (non-archived)</option>
            {PROPERTY_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="property-type-filter">Type</label>
          <br />
          <select
            id="property-type-filter"
            value={draftType}
            onChange={(event) =>
              setDraftType(event.target.value as "" | PropertyType)
            }
            style={fieldStyle}
          >
            <option value="">Any type</option>
            {PROPERTY_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="property-listing-filter">Listing</label>
          <br />
          <select
            id="property-listing-filter"
            value={draftListing}
            onChange={(event) =>
              setDraftListing(
                event.target.value as "" | PropertyListingStatus,
              )
            }
            style={fieldStyle}
          >
            <option value="">Any listing status</option>
            {PROPERTY_LISTING_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="property-sort">Sort</label>
          <br />
          <select
            id="property-sort"
            value={draftSort}
            onChange={(event) =>
              setDraftSort(
                event.target.value as NonNullable<ListPropertyParams["sort"]>,
              )
            }
            style={fieldStyle}
          >
            <option value="createdAt">Created</option>
            <option value="updatedAt">Updated</option>
            <option value="name">Name</option>
          </select>
        </div>

        <div>
          <label htmlFor="property-order">Order</label>
          <br />
          <select
            id="property-order"
            value={draftOrder}
            onChange={(event) =>
              setDraftOrder(event.target.value as "asc" | "desc")
            }
            style={fieldStyle}
          >
            <option value="desc">Descending</option>
            <option value="asc">Ascending</option>
          </select>
        </div>

        <button type="submit" style={{ padding: "0.45rem 1rem" }}>
          Apply
        </button>
        <button
          type="button"
          onClick={resetFilters}
          style={{ padding: "0.45rem 1rem" }}
        >
          Reset
        </button>
      </form>

      {error ? <p style={{ color: "crimson" }}>{error}</p> : null}
      {isLoading ? <p>Loading properties...</p> : null}

      {!isLoading && !error && properties.length === 0 ? (
        <p style={{ color: "#666" }}>No properties match these filters.</p>
      ) : null}

      <ul style={{ listStyle: "none", padding: 0 }}>
        {properties.map((property) => (
          <li
            key={property.id}
            style={{
              border: "1px solid #ddd",
              borderRadius: 8,
              padding: "0.75rem 1rem",
              marginBottom: "0.75rem",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: "1rem",
              }}
            >
              <div>
                <Link to={`/workspaces/${workspaceId}/properties/${property.id}`}>
                  <strong>{property.name}</strong>
                </Link>
                <div style={{ color: "#555", fontSize: 14 }}>
                  {property.propertyType ?? "OTHER"} ·{" "}
                  {formatAddress(property.address)}
                </div>
              </div>
              <div style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                <PropertyStatusBadge status={property.status} />
                <br />
                <ListingStatusBadge status={property.listingStatus} />
                <div style={{ color: "#555", fontSize: 13 }}>
                  {property.unitCount ?? 0} unit
                  {(property.unitCount ?? 0) === 1 ? "" : "s"}
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>

      {pagination && pagination.totalPages > 1 ? (
        <div
          style={{
            display: "flex",
            gap: "0.5rem",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <button
            type="button"
            disabled={!pagination.hasPreviousPage}
            onClick={() => goToPage(pagination.page - 1)}
          >
            Previous
          </button>
          <span>
            Page {pagination.page} of {pagination.totalPages} ({pagination.total}{" "}
            total)
          </span>
          <button
            type="button"
            disabled={!pagination.hasNextPage}
            onClick={() => goToPage(pagination.page + 1)}
          >
            Next
          </button>
        </div>
      ) : null}
    </div>
  );
}

export default PropertiesPage;
