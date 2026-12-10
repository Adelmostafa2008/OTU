import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext";

const AdminDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) {
      navigate("/login", { replace: true });
      return;
    }
    if (String(user.role ?? "").toLowerCase() !== "admin") {
      navigate("/", { replace: true });
    }
  }, [user, navigate]);

  if (!user || String(user.role ?? "").toLowerCase() !== "admin") {
    return null;
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <div className="page-header">
        <h1 className="page-title">Admin dashboard</h1>
        <p className="page-subtitle">
          Platform-wide management tools for administrators.
        </p>
      </div>

      <div className="panel-flat flex flex-col items-center gap-3 px-5 py-10 text-center">
        <p className="m-0 text-[15px] font-semibold text-gray-900">
          Platform overview is in development
        </p>
        <p className="m-0 max-w-md text-sm leading-relaxed text-gray-500">
          Account management is available today. Usage statistics and bulk tools
          will be added here in a later release.
        </p>
        <button
          type="button"
          onClick={() => navigate("/add-user")}
          className="btn btn-secondary btn-sm"
        >
          Add a user
        </button>
      </div>
    </div>
  );
};

export default AdminDashboard;
