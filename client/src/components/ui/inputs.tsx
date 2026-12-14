import { Eye, EyeOff } from "lucide-react";
import {
  useState,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  hasError?: boolean;
};

export const Input = ({ hasError, className, ...rest }: InputProps) => (
  <input
    className={[
      "ui-input",
      hasError ? "ui-input--error" : "",
      className ?? "",
    ]
      .filter(Boolean)
      .join(" ")}
    aria-invalid={hasError || undefined}
    {...rest}
  />
);

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  hasError?: boolean;
};

export const Select = ({ hasError, className, ...rest }: SelectProps) => (
  <select
    className={[
      "ui-select",
      hasError ? "ui-select--error" : "",
      className ?? "",
    ]
      .filter(Boolean)
      .join(" ")}
    aria-invalid={hasError || undefined}
    {...rest}
  />
);

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  hasError?: boolean;
};

export const Textarea = ({ hasError, className, ...rest }: TextareaProps) => (
  <textarea
    className={[
      "ui-textarea",
      hasError ? "ui-textarea--error" : "",
      className ?? "",
    ]
      .filter(Boolean)
      .join(" ")}
    aria-invalid={hasError || undefined}
    {...rest}
  />
);

type PasswordInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  hasError?: boolean;
};

export const PasswordInput = ({
  hasError,
  className,
  ...rest
}: PasswordInputProps) => {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <div className="ui-password">
      <Input
        type={isVisible ? "text" : "password"}
        hasError={hasError}
        className={className}
        {...rest}
      />
      <button
        type="button"
        className="ui-password__toggle"
        onClick={() => setIsVisible((current) => !current)}
        aria-label={isVisible ? "Hide password" : "Show password"}
        aria-pressed={isVisible}
      >
        {isVisible ? (
          <EyeOff size={16} aria-hidden="true" />
        ) : (
          <Eye size={16} aria-hidden="true" />
        )}
      </button>
    </div>
  );
};
