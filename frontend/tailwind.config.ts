import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ginova: {
          bg: "#09090b",
          surface: "#111115",
          border: "#27272a",
          accent: "#38bdf8",
          accent2: "#818cf8",
        },
      },
    },
  },
  plugins: [],
};
export default config;
