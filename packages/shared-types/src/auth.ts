// ============================================================
// @resq/shared-types — Auth domain types
// ============================================================

export interface OtpRequestPayload {
  phoneNumber: string;
  countryCode: string;
}

export interface OtpVerifyPayload {
  phoneNumber: string;
  countryCode: string;
  otp: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface RefreshTokenPayload {
  refreshToken: string;
}

export interface JwtPayload {
  sub: string; // user id
  phone: string;
  iat: number;
  exp: number;
}
