import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext";
import api from "./AxiosHelper";
import { useSnack } from "./SnackbarContext.jsx";
import { FiEye, FiEyeOff } from "react-icons/fi";

const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [localError, setLocalError] = useState("");
  const { ShowSnackBar } = useSnack();
  const [cool, setCool] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handelSnack = (msg, ty) => {
    if (!cool) {
      setCool(true);
      ShowSnackBar(msg, ty);
      setTimeout(() => {
        setCool(false);
      }, 5000);
    }
  };

  const handleLoginRequest = async (credentials) => {
    setLoading(true);
    setLocalError("");
    try {
      const response = await api.post("/reg/login", credentials);

      const data = response?.data;
      const userData = typeof data === "object" && data !== null ? data : null;

      login(userData);
      const successMsg =
        response?.plainMessage ||
        response?.message ||
        (typeof data === "string" ? data : data?.message) ||
        "Signed in successfully.";
      const isError = typeof data === "object" && data?.success === false;
      handelSnack(successMsg, isError ? "info" : "success");

      if (userData?.role === "admin") {
        navigate("/admin", { replace: true });
      } else {
        navigate("/", { replace: true });
      }
    } catch (err) {
      const serverMsg =
        err?.plainMessage ||
        err?.message ||
        err?.response?.plainMessage ||
        err?.response?.message ||
        (typeof err?.response?.data === "string" ? err.response.data : null) ||
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.response?.data?.msg ||
        null;

      const status = err?.response?.status;
      if (status === 401) {
        const msg = serverMsg ?? "Invalid email or password.";
        handelSnack(msg, "error");
        return;
      }
      if (status === 400 && serverMsg) {
        handelSnack(serverMsg, "warn");
        return;
      }

      const msg = serverMsg ?? "Invalid Email Or Password.";
      handelSnack(msg, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError("");

    if (!email.trim() || !password.trim()) {
      setLocalError("Please fill in all fields.");
      return;
    }

    if (!email.includes("@")) {
      setLocalError("Please enter a valid email address.");
      return;
    }

    await handleLoginRequest({ email: email.trim(), password });
  };

  const handleGuestLogin = async () => {
    await handleLoginRequest({ email: "guest@otu.eg", password: "Guest123;" });
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-10 box-border sm:px-6">
      <div className="w-full max-w-md">
        <div className="mb-7 w-full text-center select-none">
          <h1 className="m-0 text-4xl font-extrabold leading-tight tracking-tight sm:text-[2.5rem]">
            <span style={{ color: "var(--color-brand-primary)" }}>OTU</span>
            <span style={{ color: "var(--color-brand-secondary)" }}>.hub</span>
          </h1>
          <p className="m-0 mt-2 text-sm text-gray-500">Sign in to continue</p>
        </div>

        <div
          className="mb-4 flex w-full flex-col gap-3 rounded-xl border bg-white px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5"
          style={{ borderColor: "var(--color-border-primary)" }}
        >
          <div className="min-w-0">
            <p className="m-0 text-sm font-semibold text-gray-900">Continue as a guest</p>
            <p className="m-0 mt-0.5 text-xs text-gray-500">
              Browse sample lessons and activities without an account.
            </p>
          </div>
          <button
            type="button"
            onClick={handleGuestLogin}
            disabled={loading}
            className="btn btn-secondary w-full flex-shrink-0 sm:w-auto"
            aria-label="Continue as a guest"
            title="Sign in as guest"
          >
            Continue
          </button>
        </div>

        <div
          className="panel w-full p-5 sm:p-6"
        >
          <div className="mb-5">
            <h2 className="m-0 text-lg font-bold text-gray-900">Welcome back</h2>
            <p className="m-0 mt-0.5 text-sm text-gray-500">
              Sign in to your OTU.hub account
            </p>
          </div>

          {localError && (
            <div
              role="alert"
              className="mb-4 rounded-lg border px-3.5 py-2.5 text-sm"
              style={{
                backgroundColor: "var(--color-error-bg)",
                borderColor: "var(--color-error-border)",
                color: "var(--color-error-text)",
              }}
            >
              {localError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label htmlFor="email" className="field-label">
                Email address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="field"
              />
            </div>

            <div>
              <label htmlFor="password" className="field-label">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  minLength={1}
                  className="field field-action"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-gray-500 hover:text-gray-700"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn btn-primary w-full">
              {loading ? (
                <span className="inline-flex items-center gap-2">
                  <span
                    className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
                    aria-hidden="true"
                  />
                  Signing in...
                </span>
              ) : (
                "Sign in"
              )}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
};

export default LoginPage;
