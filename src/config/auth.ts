// config/auth.ts
export const JWT_SECRET = "VbSyQYMJL+8QMKJkq77+5BcHitvrP0Gu2Kp7DsGoe2U=";
export const JWT_ISSUER = "mi-app";
export const JWT_AUDIENCE = "mi-app-web";
export const ACCESS_TTL = "15m";
export const REFRESH_TTL_DAYS = 7; // o 30

export const addDays = (d: Date, days: number) => {
  const r = new Date(d);
  r.setDate(r.getDate() + days);
  return r;
};
