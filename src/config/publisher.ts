export const publisher = {
  name: process.env.PUBLISHER_NAME ?? "Editora Aberta",
  tagline: process.env.PUBLISHER_TAGLINE ?? "Publicação independente, automatizada e humana",
  timezone: process.env.PUBLISHER_TIMEZONE ?? "America/Sao_Paulo",
  baseUrl: process.env.PUBLIC_BASE_URL ?? "http://localhost:3000",
};
