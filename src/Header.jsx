import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext";
import { FiLogOut, FiMenu, FiX } from "react-icons/fi";

const Header = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const closeButtonRef = useRef(null);
  const menuButtonRef = useRef(null);
  const wasOpenRef = useRef(false);

  const handleLogout = () => {
    try {
      logout();
    } catch {
      // be defensive: auth context may or may not expose logout
    }
    localStorage.removeItem("user");
    setOpen(false);
    navigate("/login", { replace: true });
  };

  const isActive = (path) => {
    if (path === "/") return location.pathname === "/";
    return location.pathname.startsWith(path);
  };

  const role = String(user?.role ?? "").toLowerCase();
  const canUpload = role === "instructor" || role === "admin";
  const isAdmin = role === "admin";

  // Navigation is grouped so the sidebar reads as a product structure rather
  // than one flat list of every link the account happens to be allowed to see.
  const groups = [
    {
      label: null,
      links: [
        { label: "Home", path: "/" },
        { label: "Subjects", path: "/subjects" },
        { label: "Profile", path: "/profile" },
      ],
    },
  ];

  if (canUpload) {
    groups.push({ label: "Teaching", links: [{ label: "Upload", path: "/upload" }] });
  }

  if (isAdmin) {
    groups.push({
      label: "Administration",
      links: [
        { label: "Admin dashboard", path: "/admin" },
        { label: "Add user", path: "/add-user" },
      ],
    });
  }

  // While the drawer is open: Escape closes it, the page behind it does not
  // scroll, and focus starts on the close button.
  useEffect(() => {
    if (!open) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("keydown", handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  // Return focus to the button that opened the drawer.
  useEffect(() => {
    if (open) {
      wasOpenRef.current = true;
      return;
    }
    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      menuButtonRef.current?.focus();
    }
  }, [open]);

  const brand = (onClick) => (
    <Link to="/" className="block no-underline text-inherit" onClick={onClick}>
      <span className="flex flex-col items-start leading-none">
        <span className="text-xl font-extrabold tracking-tight">
          <span style={{ color: "var(--color-brand-primary)" }}>OTU</span>
          <span style={{ color: "var(--color-brand-secondary)" }}>.hub</span>
        </span>
        <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-gray-400">
          Learning platform
        </span>
      </span>
    </Link>
  );

  const navList = (onNavigate) => (
    <nav aria-label="Main navigation" className="flex flex-col gap-6">
      {groups.map((group) => (
        <div key={group.label ?? "main"} className="flex flex-col gap-1">
          {group.label ? (
            <p className="eyebrow mb-1 px-3">{group.label}</p>
          ) : null}
          {group.links.map((link) => {
            const active = isActive(link.path);
            return (
              <Link
                key={link.path}
                to={link.path}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={`relative block rounded-lg px-3 py-2.5 text-sm no-underline transition-colors ${
                  active
                    ? "bg-gray-100 font-semibold text-gray-900"
                    : "font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                }`}
              >
                {active ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-2 left-0 w-[3px] rounded-full"
                    style={{ backgroundColor: "var(--color-brand-primary-dark)" }}
                  />
                ) : null}
                {link.label}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );

  const account = (
    <div className="flex flex-col gap-3">
      {user ? (
        <div
          className="min-w-0 rounded-lg border px-3 py-2.5"
          style={{ borderColor: "var(--color-border-primary)" }}
        >
          <p className="m-0 truncate text-[13px] font-semibold text-gray-900">
            {user.name || user.email || "Signed in"}
          </p>
          <p className="m-0 mt-0.5 text-[11px] font-medium uppercase tracking-[0.08em] text-gray-500">
            {user.role || "member"}
          </p>
        </div>
      ) : null}

      {user ? (
        <button
          type="button"
          onClick={handleLogout}
          className="btn btn-quiet w-full"
        >
          <FiLogOut className="shrink-0" size={15} aria-hidden="true" />
          Sign out
        </button>
      ) : (
        <Link to="/login" onClick={() => setOpen(false)} className="btn btn-primary w-full">
          Sign in
        </Link>
      )}
    </div>
  );

  return (
    <>
      <header
        className="fixed inset-x-0 top-0 z-50 flex h-[var(--mobile-bar-height)] items-center justify-between gap-3 border-b px-4 box-border lg:inset-y-0 lg:right-auto lg:h-auto lg:w-[var(--sidebar-width)] lg:flex-col lg:items-stretch lg:justify-start lg:gap-0 lg:border-b-0 lg:border-r lg:px-4 lg:py-5"
        style={{
          backgroundColor: "var(--color-bg-primary)",
          borderColor: "var(--color-border-primary)",
        }}
      >
        <div className="lg:px-2 lg:pb-6">{brand()}</div>

        <button
          ref={menuButtonRef}
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open navigation menu"
          aria-expanded={open}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border text-gray-700 cursor-pointer lg:hidden"
          style={{ borderColor: "var(--color-border-secondary)" }}
        >
          <FiMenu size={20} aria-hidden="true" />
        </button>

        <div className="hidden lg:flex lg:min-h-0 lg:flex-1 lg:flex-col">
          <div className="flex-1 overflow-y-auto">{navList()}</div>
          <div className="mt-4 border-t pt-4" style={{ borderColor: "var(--color-border-primary)" }}>
            {account}
          </div>
        </div>
      </header>

      {open && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
            className="absolute inset-y-0 left-0 flex w-[280px] max-w-[86vw] flex-col gap-5 overflow-y-auto border-r p-5 box-border"
            style={{
              backgroundColor: "var(--color-bg-primary)",
              borderColor: "var(--color-border-primary)",
            }}
          >
            <div className="flex items-start justify-between gap-3">
              {brand(() => setOpen(false))}
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close navigation menu"
                className="inline-flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg border text-gray-700 cursor-pointer"
                style={{ borderColor: "var(--color-border-secondary)" }}
              >
                <FiX size={18} aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1">{navList(() => setOpen(false))}</div>
            <div
              className="mt-auto border-t pt-4"
              style={{ borderColor: "var(--color-border-primary)" }}
            >
              {account}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Header;
