import type { MetadataRoute } from "next";

const icon96 = [{ src: "/icons/96.png", sizes: "96x96", type: "image/png" }];

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "NONI",
    short_name: "NONI",
    description: "Fictional powerscaling backed by cited evidence.",
    id: "/",
    lang: "en",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#000000",
    theme_color: "#000000",
    categories: ["entertainment", "games"],
    icons: [
      { src: "/icons/192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    screenshots: [
      {
        src: "/install/characterdesktop.png",
        sizes: "1544x948",
        type: "image/png",
        form_factor: "wide",
        label: "Characterdesktop",
      },
      {
        src: "/install/homedesktop.png",
        sizes: "1544x948",
        type: "image/png",
        form_factor: "wide",
        label: "Homedesktop",
      },
      {
        src: "/install/leaderboarddesktop.png",
        sizes: "1544x948",
        type: "image/png",
        form_factor: "wide",
        label: "Leaderboarddesktop",
      },
      {
        src: "/install/playdesktop.png",
        sizes: "1544x948",
        type: "image/png",
        form_factor: "wide",
        label: "Playdesktop",
      },
      {
        src: "/install/charactermobile.png",
        sizes: "804x1600",
        type: "image/png",
        form_factor: "narrow",
        label: "Charactermobile",
      },
      {
        src: "/install/homemobile.png",
        sizes: "800x1600",
        type: "image/png",
        form_factor: "narrow",
        label: "Homemobile",
      },
      {
        src: "/install/leaderboardmobile.png",
        sizes: "804x1600",
        type: "image/png",
        form_factor: "narrow",
        label: "Leaderboardmobile",
      },
      {
        src: "/install/playmobile.png",
        sizes: "802x1600",
        type: "image/png",
        form_factor: "narrow",
        label: "Playmobile",
      },
    ],
    shortcuts: [
      { name: "Battle", url: "/battle", icons: icon96 },
      { name: "Play", url: "/play", icons: icon96 },
      { name: "Leaderboard", url: "/leaderboard", icons: icon96 },
    ],
  };
}
