/**
 * Phone number validation utility.
 * Used across screens for consistent validation.
 */
export const isValidPhoneNumber = (phone: string): boolean => {
  return /^\d{7,15}$/.test(phone);
};

export const isValidCountryCode = (code: string): boolean => {
  return /^\+\d{1,4}$/.test(code);
};

export const formatPhoneDisplay = (countryCode: string, phone: string): string => {
  return `${countryCode} ${phone}`;
};
