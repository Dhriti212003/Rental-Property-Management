import { BrandMark } from "./BrandMark";

export const FullPageLoader = ({ label = "Loading..." }: { label?: string }) => (
  <div className="route-state" role="status" aria-live="polite">
    <div className="route-state__card">
      <div className="route-state__brand">
        <BrandMark />
      </div>
      <span className="route-state__spinner">
        <span className="ui-spinner" aria-hidden="true" />
      </span>
      <p className="route-state__status">
        {label}
      </p>
    </div>
  </div>
);
