import { ShieldCheck } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import { AuthLayout } from "../components/layout/AuthLayout";
import { BrandMark } from "../components/layout/BrandMark";
import { Alert } from "../components/ui/Alert";
import { Button } from "../components/ui/Button";
import { Field } from "../components/ui/Field";
import { Input, PasswordInput } from "../components/ui/inputs";
import { useAuth } from "../context/auth-context";
import { getErrorMessage } from "../utils/getErrorMessage";
import { getSafeRedirect } from "../utils/redirect";

function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = getSafeRedirect(searchParams.get("redirect"));
  const rawRedirect = searchParams.get("redirect");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      await register(name, email, password);
      navigate(redirectTo, { replace: true });
    } catch (submitError) {
      setError(getErrorMessage(submitError));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout>
      <div className="auth-card__brand">
        <BrandMark />
      </div>
      <div className="auth-card__header">
        <p className="ui-page-header__eyebrow">Get started</p>
        <h1 className="auth-card__title">Create your account</h1>
        <p className="auth-card__description">
          Set up a secure account and start managing your portfolio.
        </p>
      </div>

      <form className="auth-form" onSubmit={handleSubmit}>
        <Field htmlFor="name" label="Full name" required>
          <Input
            id="name"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoComplete="name"
            placeholder="Your name"
            required
            minLength={2}
            maxLength={80}
          />
        </Field>

        <Field htmlFor="email" label="Email address" required>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            placeholder="you@example.com"
            required
          />
        </Field>

        <Field
          htmlFor="password"
          label="Password"
          hint="Use at least 12 characters."
          required
        >
          <PasswordInput
            id="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="new-password"
            placeholder="Create a strong password"
            required
            minLength={12}
            maxLength={72}
          />
        </Field>

        {error ? <Alert tone="danger">{error}</Alert> : null}

        <Button
          type="submit"
          size="lg"
          block
          isLoading={isSubmitting}
          loadingLabel="Creating account..."
        >
          Create account
        </Button>
      </form>

      <p className="auth-card__footer">
        Already have an account?{" "}
        <Link
          to={
            rawRedirect
              ? `/login?redirect=${encodeURIComponent(rawRedirect)}`
              : "/login"
          }
        >
          Log in
        </Link>
      </p>

      <div className="auth-invite-note">
        <ShieldCheck size={16} aria-hidden="true" />
        <span>
          Your password is securely hashed. Workspace access is always checked
          by the server.
        </span>
      </div>
    </AuthLayout>
  );
}

export default RegisterPage;
