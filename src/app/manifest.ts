import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Aesteros · Estudios de neuromarketing",
    short_name: "Aesteros",
    description:
      "Diseña, aplica y analiza estudios de seguimiento ocular, asociación implícita, percepción y diagnóstico digital.",
    start_url: "/projects",
    display: "standalone",
    background_color: "#f7f7f5",
    theme_color: "#ffb000",
    lang: "es-MX",
    icons: [
      {
        src: "/brand/aesteros/aesteros-icono-claro-180.png",
        sizes: "180x180",
        type: "image/png",
      },
      {
        src: "/brand/aesteros/aesteros-icono-claro-512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/brand/aesteros/aesteros-icono-claro-1024.png",
        sizes: "1024x1024",
        type: "image/png",
      },
    ],
  };
}
