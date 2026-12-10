const Footer = () => {
  const year = new Date().getFullYear();

  return (
    <footer
      className="border-t px-4 py-5 box-border sm:px-6 "
      style={{
        backgroundColor: "var(--color-bg-primary)",
        borderColor: "var(--color-border-primary)",
      }}
    >
      <div className="mx-auto flex max-w-7xl flex-col w-full items-center gap-1.5 text-center sm:flex-row sm:justify-between sm:text-left">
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
