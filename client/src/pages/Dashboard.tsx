import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../context/auth-context";

function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);

    try {
      await logout();
      navigate("/login", { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  };

  if (!user) {
    return null;
  }

  return (
    <div style={{ maxWidth: 480, margin: "4rem auto", fontFamily: "system-ui" }}>
      <h1>Welcome, {user.name}</h1>

      <ul>
        <li>Email: {user.email}</li>
        <li>Status: {user.status}</li>
        <li>Member since: {new Date(user.createdAt).toLocaleDateString()}</li>
      </ul>

      <button
        type="button"
        onClick={handleLogout}
        disabled={isLoggingOut}
        style={{ padding: "0.5rem 1rem" }}
      >
        {isLoggingOut ? "Logging out..." : "Log out"}
      </button>
    </div>
  );
}

export default DashboardPage;
