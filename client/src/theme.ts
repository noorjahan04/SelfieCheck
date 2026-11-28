import { alpha, createTheme } from '@mui/material/styles';

/**
 * Palette: deep forest green (taken from the Moneyview logo) + soft grey-green neutrals, the same calm base most banking and lending
 * tools use. Colour is kept for meaning only (risk, success, errors), so a red or
 * amber badge stands out on a quiet page.
 */
const brand = '#144835';
const ink = '#13221b';
const muted = '#56675f';
const line = '#e3e9e6';
const fieldLine = '#c5d0ca';

/** Deep green used by the sidebar and the sign-in panel. */
export const sidebarBackground = 'linear-gradient(180deg, #17553d 0%, #0e3526 100%)';
/** Strong dark button colour (for example the "New link" action). */
export const darkButton = { background: '#144835', hover: '#0e3426' };

export const theme = createTheme({
  palette: {
    primary: { main: brand, dark: '#0e3426', light: '#2f7a5c' },
    secondary: { main: '#0f766e' },
    success: { main: '#0f7b4f' },
    warning: { main: '#b45309' },
    error: { main: '#b42318' },
    info: { main: '#1b6a9c' },
    background: { default: '#f4f7f5', paper: '#ffffff' },
    text: { primary: ink, secondary: muted },
    divider: line,
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily:
      '"Inter", system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    h1: { fontSize: '1.625rem', fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1.25 },
    h2: { fontSize: '1.125rem', fontWeight: 650, letterSpacing: '-0.01em' },
    h3: { fontSize: '1rem', fontWeight: 600 },
    button: { textTransform: 'none', fontWeight: 600 },
    overline: { fontWeight: 600, letterSpacing: '0.06em' },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        html: { WebkitTextSizeAdjust: '100%' },
        body: { overflowX: 'hidden' },
        ':focus-visible': { outline: `2px solid ${brand}`, outlineOffset: 2 },
        // Keep browser autofill from painting a yellow/blue box over the field.
        'input:-webkit-autofill, input:-webkit-autofill:hover, input:-webkit-autofill:focus': {
          WebkitBoxShadow: '0 0 0 100px #ffffff inset',
          WebkitTextFillColor: ink,
          caretColor: ink,
          transition: 'background-color 9999s ease-out 0s',
        },
        '@media (prefers-reduced-motion: reduce)': {
          '*': { transition: 'none !important', animation: 'none !important' },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        outlined: { borderColor: line },
        elevation1: { boxShadow: '0 1px 2px rgba(14,52,38,0.06), 0 4px 16px rgba(14,52,38,0.05)' },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 8, minHeight: 40 },
        sizeLarge: { minHeight: 48, fontSize: '1rem', paddingInline: 22 },
        containedPrimary: { '&:hover': { backgroundColor: '#0e3426' } },
        outlinedPrimary: { borderColor: fieldLine },
      },
    },
    MuiIconButton: { styleOverrides: { root: { borderRadius: 8 } } },
    MuiChip: { styleOverrides: { root: { fontWeight: 600 } } },
    MuiTextField: { defaultProps: { fullWidth: true } },

    // Labels sit above the field and never move, so autofilled or pre-filled values
    // can no longer collide with them.
    MuiInputLabel: {
      styleOverrides: {
        root: {
          '&&': {
            position: 'static',
            transform: 'none',
            maxWidth: '100%',
            marginBottom: 6,
            pointerEvents: 'auto',
            fontSize: '0.875rem',
            fontWeight: 600,
            lineHeight: 1.4,
            color: ink,
          },
          '&&.Mui-focused': { color: brand },
          '&&.Mui-error': { color: '#b42318' },
          '& .MuiFormLabel-asterisk': { color: '#b42318' },
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          background: '#fff',
          borderRadius: 8,
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#7f9389' },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: brand, borderWidth: 2 },
        },
        input: { '&::placeholder': { color: '#869a90', opacity: 1 } },
        notchedOutline: {
          top: 0,
          borderColor: fieldLine,
          '& legend': { display: 'none' },
        },
      },
    },
    MuiFormHelperText: { styleOverrides: { root: { marginInline: 2, marginTop: 6 } } },
    MuiAlert: { styleOverrides: { root: { borderRadius: 10, alignItems: 'flex-start' } } },
    MuiTableCell: {
      styleOverrides: {
        head: {
          fontWeight: 600,
          fontSize: '0.8125rem',
          color: ink,
          background: '#f8faf9',
          whiteSpace: 'nowrap',
          paddingBlock: 12,
        },
        root: { borderColor: line, paddingBlock: 12 },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: { '&.MuiTableRow-hover:hover': { backgroundColor: alpha(brand, 0.04) } },
      },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 600,
          borderRadius: 999,
          paddingInline: 14,
          color: muted,
          '&.Mui-selected': {
            color: '#fff',
            backgroundColor: brand,
            '&:hover': { backgroundColor: '#0e3426' },
          },
        },
      },
    },
    MuiToggleButtonGroup: {
      styleOverrides: {
        root: { gap: 8, flexWrap: 'wrap' },
        grouped: {
          border: `1px solid ${fieldLine} !important`,
          borderRadius: '999px !important',
          marginLeft: '0 !important',
        },
      },
    },
    MuiPaginationItem: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          fontWeight: 600,
          borderColor: fieldLine,
          '&.Mui-selected, &.Mui-selected:hover': {
            background: brand,
            color: '#fff',
            borderColor: brand,
          },
        },
      },
    },
    MuiDialog: { styleOverrides: { paper: { borderRadius: 14 } } },
    MuiTooltip: { defaultProps: { arrow: true } },
  },
});
