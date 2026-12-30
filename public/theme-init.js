(() => {
  try {
    const savedTheme = localStorage.getItem("finwise.theme");
    const prefersDark =
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches;
    const theme =
      savedTheme === "light" || savedTheme === "dark"
        ? savedTheme
        : prefersDark
          ? "dark"
          : "light";
    document.documentElement.dataset.theme = theme;
    document.documentElement.setAttribute("zaui-theme", theme);
    document.documentElement.style.colorScheme = theme;
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute(
        "content",
        theme === "dark" ? "#181726" : "#F3F0FA"
      );
    }
  } catch {
    document.documentElement.dataset.theme = "light";
    document.documentElement.setAttribute("zaui-theme", "light");
  }
})();
