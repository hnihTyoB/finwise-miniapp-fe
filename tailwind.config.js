const colorToken = (name) => `rgb(var(--color-clay-${name}) / <alpha-value>)`;

module.exports = {
  darkMode: ["selector", '[zaui-theme="dark"]'],
  content: ["./src/**/*.{js,jsx,ts,tsx,vue}", "./index.html"],
  theme: {
    extend: {
      colors: {
        clay: {
          bg: colorToken("bg"),
          surface: colorToken("surface"),
          primary: colorToken("primary"),
          "primary-soft": colorToken("primary-soft"),
          "primary-dark": colorToken("primary-dark"),
          income: colorToken("income"),
          "income-soft": colorToken("income-soft"),
          expense: colorToken("expense"),
          "expense-soft": colorToken("expense-soft"),
          warning: colorToken("warning"),
          "warning-soft": colorToken("warning-soft"),
          info: colorToken("info"),
          "info-soft": colorToken("info-soft"),
          text: colorToken("text"),
          "text-muted": colorToken("text-muted"),
          border: colorToken("border"),
          highlight: colorToken("highlight"),
          "on-primary": colorToken("on-primary"),
          "on-status": colorToken("on-status"),
          overlay: colorToken("overlay"),
          "badge-primary-bg": colorToken("badge-primary-bg"),
          "badge-primary-text": colorToken("badge-primary-text"),
          "badge-primary-border": colorToken("badge-primary-border"),
          "badge-income-bg": colorToken("badge-income-bg"),
          "badge-income-text": colorToken("badge-income-text"),
          "badge-income-border": colorToken("badge-income-border"),
          "badge-expense-bg": colorToken("badge-expense-bg"),
          "badge-expense-text": colorToken("badge-expense-text"),
          "badge-expense-border": colorToken("badge-expense-border"),
          "badge-warning-bg": colorToken("badge-warning-bg"),
          "badge-warning-text": colorToken("badge-warning-text"),
          "badge-warning-border": colorToken("badge-warning-border"),
          "badge-info-bg": colorToken("badge-info-bg"),
          "badge-info-text": colorToken("badge-info-text"),
          "badge-info-border": colorToken("badge-info-border"),
        },
      },
      borderRadius: {
        "clay-sm": "16px",
        "clay": "24px",
        "clay-lg": "32px",
      },
      boxShadow: {
        "clay-raised": "var(--shadow-clay-raised)",
        "clay-hover": "var(--shadow-clay-hover)",
        "clay-pressed": "var(--shadow-clay-pressed)",
        "clay-modal": "var(--shadow-clay-modal)",
        "clay-progress": "var(--shadow-clay-progress)",
      },
      fontFamily: {
        baloo: ["'Baloo 2'", "sans-serif"],
        nunito: ["Nunito", "sans-serif"],
      },
      keyframes: {
        "modal-backdrop-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "modal-content-in": {
          "0%": {
            opacity: "0",
            transform: "translateY(24px) scale(0.96)",
          },
          "70%": {
            opacity: "1",
            transform: "translateY(-3px) scale(1.01)",
          },
          "100%": {
            opacity: "1",
            transform: "translateY(0) scale(1)",
          },
        },
      },
      animation: {
        "modal-backdrop-in": "modal-backdrop-in 180ms ease-out both",
        "modal-content-in": "modal-content-in 300ms cubic-bezier(0.22, 1, 0.36, 1) both",
      },
    },
  },
  plugins: [],
};
