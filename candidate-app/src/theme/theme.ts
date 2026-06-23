/**
 * Design system tokens for JamJoys.
 *
 * Clean, modern light theme with flat design. We avoid gradients and complex shadows,
 * focusing on solid colors, clean borders, and flat pushable buttons (Duolingo style).
 */

export const theme = {
  colors: {
    // Light mode palette
    background: '#F7F7F8',          // Light gray page background
    surface: '#FFFFFF',             // White card/container surface
    surfaceElevated: '#F0F0F3',     // Slightly tinted elevated containers/inputs
    border: '#E0E0E6',              // Clean, soft borders
    borderFocused: '#58CC02',       // Accent border (Duolingo green)

    // Flat colors (no gradients)
    primary: '#FF7A00',             // Solid orange
    primaryDark: '#D35F00',         // For pushable button bottom border
    secondary: '#58CC02',           // Duolingo green
    secondaryDark: '#46A302',       // Darker green for pushable border
    accent: '#1CB0F6',              // Bright sky blue
    accentDark: '#1899D6',

    textPrimary: '#1A1A2E',         // Near-black text for readability
    textSecondary: '#6B6B80',       // Medium gray secondary text
    textMuted: '#A0A0B0',           // Muted/placeholder text

    error: '#FF4B4B',               // Red error
    errorDark: '#EA2B2B',
    success: '#58CC02',
    warning: '#FFC800',             // Yellow alert

    overlay: 'rgba(0, 0, 0, 0.4)',  // Modal overlays (lighter for light theme)
  },

  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    xxl: 32,
  },

  radius: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    round: 9999,
  },

  typography: {
    sizes: {
      xs: 12,
      sm: 14,
      md: 16,
      lg: 18,
      xl: 22,
      xxl: 26,
      display: 32,
    },
    weights: {
      regular: '400' as const,
      medium: '500' as const,
      semibold: '600' as const,
      bold: '700' as const,
    },
  },
};

export default theme;

