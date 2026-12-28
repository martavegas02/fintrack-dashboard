// En producción, la API se sirve desde el mismo dominio que la web (ver vercel.json).
export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ??
  (process.env.NODE_ENV === "development" ? "http://127.0.0.1:8000" : "");
