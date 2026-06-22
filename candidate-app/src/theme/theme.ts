/**
 * Design system tokens for JamJoys.
 *
 * Minimal, clean, and modern flat design. We avoid gradients and complex shadows,
 * focusing on solid colors, clean borders, and flat pushable buttons (Duolingo style).
 */

export const theme = {
  colors: {
    // Dark mode/Slate minimal palette
    background: '#121216',       // Solid slate dark background
    surface: '#1A1A22',          // Container surface
    surfaceElevated: '#22222E',  // Elevated containers/inputs
    border: '#2D2D3D',           // Clean, sharp borders
    borderFocused: '#58CC02',    // Accent border (e.g. Duolingo green or primary orange)

    // Flat colors (no gradients)
    primary: '#FF7A00',          // Solid orange
    primaryDark: '#D35F00',      // For pushable button bottom border
    secondary: '#58CC02',        // Duolingo green
    secondaryDark: '#46A302',    // Darker green for pushable border
    accent: '#1CB0F6',           // Bright sky blue
    accentDark: '#1899D6',

    textPrimary: '#FFFFFF',
    textSecondary: '#AFAFAE',
    textMuted: '#666676',

    error: '#FF4B4B',            // Red error
    errorDark: '#EA2B2B',
    success: '#58CC02',
    warning: '#FFC800',          // Yellow alert

    overlay: 'rgba(0, 0, 0, 0.7)',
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
