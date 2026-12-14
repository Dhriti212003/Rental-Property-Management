import { ChevronLeft, ChevronRight } from "lucide-react";

import type { PaginationMeta } from "../../types/pagination";
import { Button } from "./Button";

type PaginationProps = {
  pagination: PaginationMeta;
  onPageChange: (page: number) => void;
  itemLabel?: string;
};

export const Pagination = ({
  pagination,
  onPageChange,
  itemLabel = "items",
}: PaginationProps) => {
  if (pagination.totalPages <= 1) {
    return null;
  }

  return (
    <nav className="ui-pagination" aria-label="Pagination">
      <Button
        size="sm"
        variant="outline"
        onClick={() => onPageChange(pagination.page - 1)}
        disabled={!pagination.hasPreviousPage}
        icon={<ChevronLeft size={15} aria-hidden="true" />}
      >
        Previous
      </Button>
      <span>
        Page {pagination.page} of {pagination.totalPages} · {pagination.total}{" "}
        {itemLabel}
      </span>
      <Button
        size="sm"
        variant="outline"
        onClick={() => onPageChange(pagination.page + 1)}
        disabled={!pagination.hasNextPage}
      >
        Next
        <ChevronRight size={15} aria-hidden="true" />
      </Button>
    </nav>
  );
};
