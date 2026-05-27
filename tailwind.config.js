/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
      },
      colors: {
        ink: {
          50: "#f6f7f9",
          100: "#eceef2",
          200: "#d4d8e0",
          300: "#aab1bf",
          400: "#7a8295",
          500: "#525c72",
          600: "#3a4358",
          700: "#2a3142",
          800: "#1b2030",
          900: "#11141d",
          950: "#0a0d15",
        },
        accent: {
          DEFAULT: "#22d3a5",
          500: "#22d3a5",
          600: "#13b48a",
        },
      },
      boxShadow: {
        card: "0 1px 2px rgba(0,0,0,0.04), 0 8px 24px -12px rgba(0,0,0,0.25)",
      },
    },
  },
  plugins: [],
};
