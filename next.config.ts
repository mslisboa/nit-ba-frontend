import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* Saída standalone: artefato de servidor mínimo para o container
     (ver Dockerfile, estágio runtime). */
  output: "standalone",

  // O modo de dados é determinado pelo cookie da requisição.
  poweredByHeader: false,
  devIndicators: { position: "bottom-left" },
};

export default nextConfig;
