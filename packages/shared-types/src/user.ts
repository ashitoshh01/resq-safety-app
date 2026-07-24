// ============================================================
// @resq/shared-types — User domain types
// From PRD Section 7: Data Models
// ============================================================

export interface User {
  id: string;
  phoneNumber: string;
  name: string | null;
  email: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  id: string;
  phoneNumber: string;
  name: string | null;
  email: string | null;
}

export interface UpdateProfilePayload {
  name?: string;
  email?: string;
}
