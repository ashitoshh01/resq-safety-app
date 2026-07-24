// ============================================================
// @resq/shared-types — Trusted Contacts domain types
// From PRD Section 7: Data Models
// ============================================================

export type InviteStatus = 'pending' | 'accepted' | 'declined';
export type AccessLevel = 'full' | 'location_only';

export interface TrustedContact {
  id: string;
  userId: string;
  contactName: string;
  relationship: string;
  phoneNumber: string;
  linkedUserId: string | null;
  inviteStatus: InviteStatus;
  accessLevel: AccessLevel;
  createdAt: string;
  updatedAt: string;
}

export interface CreateContactPayload {
  contactName: string;
  relationship: string;
  phoneNumber: string;
  countryCode: string;
  accessLevel?: AccessLevel;
}

export interface UpdateContactPayload {
  contactName?: string;
  relationship?: string;
  accessLevel?: AccessLevel;
}
