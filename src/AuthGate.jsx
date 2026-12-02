import { useEffect, useState } from "react";
import { ApiError, apiRequest } from "./api";
import App from "./App";
import Register from "./pages/Register";

const ACCESS_TOKEN_KEY = "enjoint_access_token";

function AuthGate() {
  const [initialToken] = useState(() =>
    window.sessionStorage.getItem(ACCESS_TOKEN_KEY),
  );
  const [accessToken, setAccessToken] = useState(initialToken);
  const [user, setUser] = useState(null);
  const [view, setView] = useState(initialToken ? "checking" : "register");
  const [restoreError, setRestoreError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (!initialToken) return;

    let isActive = true;

    apiRequest("/auth/me", { token: initialToken })
      .then((currentUser) => {
        if (isActive) {
          setUser(currentUser);
          setView("app");
        }
      })
      .catch((error) => {
        if (!isActive) return;

        if (error instanceof ApiError && error.status === 401) {
          window.sessionStorage.removeItem(ACCESS_TOKEN_KEY);
          setAccessToken(null);
          setUser(null);
          setView("register");
          return;
        }

        setRestoreError(error.message);
        setView("error");
      });

    return () => {
      isActive = false;
    };
  }, [initialToken, retryCount]);

  const handleRegistered = (authResponse) => {
    window.sessionStorage.setItem(ACCESS_TOKEN_KEY, authResponse.access_token);
    setAccessToken(authResponse.access_token);
    setUser(authResponse.user);
    setView("app");
  };

  if (view === "checking") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#fff] font-rubik text-ink dark:bg-[#05070a] dark:text-white">
        Checking your session...
      </main>
    );
  }

  if (view === "error") {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#fff] px-6 font-rubik text-ink dark:bg-[#05070a] dark:text-white">
        <p role="alert" className="text-center">
          Could not check your session: {restoreError}
        </p>
        <button
          type="button"
          className="rounded-full bg-brand-pink px-5 py-3 text-white"
          onClick={() => {
            setRestoreError("");
            setView("checking");
            setRetryCount((count) => count + 1);
          }}
        >
          Retry
        </button>
      </main>
    );
  }

  if (view === "register") {
    return <Register onRegistered={handleRegistered} />;
  }

  return (
    <App
      accessToken={accessToken}
      onUserUpdated={setUser}
      user={user}
    />
  );
}

export default AuthGate;
