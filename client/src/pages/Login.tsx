import { Mail } from "lucide-react";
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

function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = getSafeRedirect(searchParams.get("redirect"));
  const rawRedirect = searchParams.get("redirect");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      await login(email, password);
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
        <p className="ui-page-header__eyebrow">Welcome back</p>
        <h1 className="auth-card__title">Log in to your workspace</h1>
        <p className="auth-card__description">
          Pick up where you left off with your properties and team.
        </p>
      </div>

      <form className="auth-form" onSubmit={handleSubmit}>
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

        <Field htmlFor="password" label="Password" required>
          <PasswordInput
            id="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            placeholder="Enter your password"
            required
          />
        </Field>

        {error ? <Alert tone="danger">{error}</Alert> : null}

        <Button
          type="submit"
          size="lg"
          block
          isLoading={isSubmitting}
          loadingLabel="Logging in..."
        >
          Log in
        </Button>
      </form>

      <p className="auth-card__footer">
        Need an account?{" "}
        <Link
          to={
            rawRedirect
              ? `/register?redirect=${encodeURIComponent(rawRedirect)}`
              : "/register"
          }
        >
          Create one
        </Link>
      </p>

      <div className="auth-invite-note">
        <Mail size={16} aria-hidden="true" />
        <span>
          Joining a team? Open the invitation link from your email to accept it
          automatically.
        </span>
      </div>
    </AuthLayout>
  );
}

export default LoginPage;
