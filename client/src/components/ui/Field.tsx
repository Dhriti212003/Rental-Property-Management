import {
  cloneElement,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from "react";

type FieldProps = {
  htmlFor: string;
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
};

type DescribedElementProps = {
  "aria-describedby"?: string;
};

export const Field = ({
  htmlFor,
  label,
  hint,
  error,
  required,
  children,
}: FieldProps) => {
  const descriptionId = error
    ? `${htmlFor}-error`
    : hint
      ? `${htmlFor}-hint`
      : undefined;

  let control = children;

  if (descriptionId && isValidElement(children)) {
    const element = children as ReactElement<DescribedElementProps>;
    const existing = element.props["aria-describedby"];
    const describedBy = [existing, descriptionId].filter(Boolean).join(" ");

    control = cloneElement(element, {
      "aria-describedby": describedBy,
    });
  }

  return (
    <div className="ui-field">
      <label className="ui-field__label" htmlFor={htmlFor}>
        {label}
        {required ? (
          <span className="ui-field__required" aria-hidden="true">
            {" "}
            *
          </span>
        ) : null}
      </label>
      {control}
      {error ? (
        <p className="ui-field__error" id={`${htmlFor}-error`}>
          {error}
        </p>
      ) : hint ? (
        <p className="ui-field__hint" id={`${htmlFor}-hint`}>
          {hint}
        </p>
      ) : null}
    </div>
  );
};
