const Footer = () => {
  const year = new Date().getFullYear();

  return (
    <footer
      className="w-full border-t"
      style={{
        backgroundColor: "var(--color-bg-primary)",
        borderColor: "var(--color-border-primary)",
      }}
    >
      {/* Same horizontal rhythm as .page-shell so the footer text lines up with
          the page content on every screen size, while the bar itself spans the
          full width of the shell. */}
      <div className="mx-auto flex w-full max-w-7xl flex-col items-center gap-1.5 px-4 py-5 text-center sm:flex-row sm:justify-between sm:px-6 sm:text-left lg:px-8 min-[1440px]:px-10">
        <span className="text-xs text-gray-500">
          © {year}{" "}
          <span className="font-semibold text-gray-700">
            <span style={{ color: "var(--color-brand-primary)" }}>OTU</span>
            <span style={{ color: "var(--color-brand-secondary)" }}>.hub</span>
          </span>
          {" · "}All rights reserved
        </span>
        <span className="text-xs text-gray-400">
          Learning platform for students, instructors and administrators
        </span>
      </div>
    </footer>
  );
};

export default Footer;
