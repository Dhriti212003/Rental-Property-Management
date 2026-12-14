export const Spinner = ({ label = "Loading" }: { label?: string }) => (
  <span className="ui-spinner" role="status" aria-label={label} />
);
