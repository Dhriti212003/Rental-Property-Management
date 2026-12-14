import { Spinner } from "./Spinner";

export const LoadingState = ({ label = "Loading..." }: { label?: string }) => (
  <div className="ui-loading-state" role="status" aria-live="polite">
    <Spinner label={label} />
    <span>{label}</span>
  </div>
);
