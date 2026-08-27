import type { MetadataRoute } from "next";

/**
 * Manifest do PWA.
 *
 * Rota de metadata tipada do App Router, e não um `public/manifest.json` escrito
 * à mão: assim o `tsc` confere o formato.
 *
 * Sem service worker por enquanto, de propósito. Manifest sozinho já entrega
 * "adicionar à tela de início" com ícone próprio e tela cheia, que é a maior
 * parte da sensação de app. Service worker mal configurado em cima do App Router
 * prende o usuário numa versão antiga em cache sem ele saber, e esse risco não
 * se paga por um cache de casco. Ver ARCHITECTURE.md.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Come Come",
    short_name: "Come Come",
    description:
      "Registro de refeições, planejamento e dispensa para a casa. Uso pessoal.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    lang: "pt-BR",
    background_color: "#fbfaf7",
    theme_color: "#2f6b4f",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      // Sem a variante maskable, o Android desenha uma moldura branca em volta
      // do ícone. A marca dela é menor para caber no recorte circular.
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
