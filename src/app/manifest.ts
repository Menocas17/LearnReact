import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "LearnReact",
    short_name: "LearnReact",
    description: "De los fundamentos de JavaScript a React avanzado, sin vacíos.",
    lang: "es",
    start_url: "/",
    display: "standalone",
    background_color: "#fbfbfa",
    theme_color: "#3b5bdb",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
