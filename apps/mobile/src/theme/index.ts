/**
 * RESQ Theme — Design tokens for the safety app.
 *
 * Designed for high-contrast, high-stress usability:
 * - Large tap targets (min 48dp)
 * - High-contrast colors
 * - Clear, readable typography
 */
export const colors = {
  // Primary — Emergency red, used sparingly for SOS actions
  primary: '#E53935',
  primaryDark: '#C62828',
  primaryLight: '#EF5350',

  // Secondary — Trust/safety blue
  secondary: '#1565C0',
  secondaryDark: '#0D47A1',
  secondaryLight: '#42A5F5',

  // Backgrounds
  background: '#0F1419',
  surface: '#1A2332',
  surfaceLight: '#243447',
  card: '#1E2D3D',

  // Text
  textPrimary: '#FFFFFF',
  textSecondary: '#8899A6',
  textMuted: '#556677',

  // Accent
  success: '#00C853',
  warning: '#FFD600',
  error: '#FF1744',

  // Input
  inputBackground: '#1A2332',
  inputBorder: '#2D4054',
  inputBorderFocus: '#1565C0',

  // Misc
  divider: '#2D4054',
  overlay: 'rgba(0, 0, 0, 0.7)',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const borderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
} as const;

export const typography = {
  title: {
    fontSize: 28,
    fontWeight: '700' as const,
    color: colors.textPrimary,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 20,
    fontWeight: '600' as const,
    color: colors.textPrimary,
  },
  body: {
    fontSize: 16,
    fontWeight: '400' as const,
    color: colors.textPrimary,
    lineHeight: 24,
  },
  bodySmall: {
    fontSize: 14,
    fontWeight: '400' as const,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  caption: {
    fontSize: 12,
    fontWeight: '400' as const,
    color: colors.textMuted,
  },
  button: {
    fontSize: 16,
    fontWeight: '600' as const,
    letterSpacing: 0.5,
  },
} as const;

export const shadows = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  button: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
} as const;
