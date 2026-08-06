module.exports = {
  darkMode: ["selector", '[zaui-theme="dark"]'],
  purge: {
    enabled: true,
    content: ["./src/**/*.{js,jsx,ts,tsx,vue}", "./index.html"],
  },
  theme: {
    extend: {
      colors: {
        clay: {
          bg: "#F3F0FA",
          surface: "#EDE9F7",
          primary: "#8B7CF6",
          "primary-dark": "#6D5BD0",
          income: "#34D399",
          expense: "#FB7185",
          warning: "#FBBF24",
          info: "#60A5FA",
          text: "#2D2A45",
          "text-muted": "#8B85A6",
          "shadow-light": "rgba(255, 255, 255, 0.85)",
          "shadow-dark": "rgba(163, 150, 208, 0.45)",
        },
      },
      borderRadius: {
        "clay-sm": "16px",
        "clay": "24px",
        "clay-lg": "32px",
      },
      boxShadow: {
        "clay-raised": "8px 8px 16px rgba(163, 150, 208, 0.45), -6px -6px 14px rgba(255, 255, 255, 0.85)",
        "clay-hover": "10px 10px 20px rgba(163, 150, 208, 0.45), -8px -8px 16px rgba(255, 255, 255, 0.85)",
        "clay-pressed": "inset 4px 4px 8px rgba(163, 150, 208, 0.45), inset -4px -4px 8px rgba(255, 255, 255, 0.85)",
      },
      fontFamily: {
        baloo: ["'Baloo 2'", "sans-serif"],
        nunito: ["Nunito", "sans-serif"],
      },
    },
  },
  plugins: [],
};
