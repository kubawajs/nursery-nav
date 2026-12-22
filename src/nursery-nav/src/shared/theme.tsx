import { createTheme } from '@mui/material/styles';

export const HEADER_HEIGHT = 64;

const headingWeight = 700;
const border = '#dfe5ef';

export const theme = createTheme({
    palette: {
        mode: 'light',
        primary: {
            light: '#e4ecfa',
            main: '#2c4b87',
            dark: '#1f3666',
            contrastText: '#ffffff',
        },
        secondary: {
            light: '#fbe4ef',
            main: '#b83272',
            dark: '#96245a',
            contrastText: '#ffffff',
        },
        success: {
            light: '#cfe8d8',
            main: '#17683c',
        },
        text: {
            primary: '#141a2e',
            secondary: '#4a5674',
        },
        background: {
            default: '#f5f7fb',
            paper: '#ffffff',
        },
        divider: border,
    },
    spacing: 8,
    shape: {
        borderRadius: 12,
    },
    typography: {
        fontFamily: ['Figtree', '"Segoe UI"', 'sans-serif'].join(','),
        h1: { fontSize: '2.125rem', fontWeight: headingWeight, lineHeight: 1.15 },
        h2: { fontSize: '1.5rem', fontWeight: headingWeight, lineHeight: 1.25 },
        h3: { fontSize: '1.25rem', fontWeight: headingWeight, lineHeight: 1.25 },
        h4: { fontSize: '1.1875rem', fontWeight: headingWeight, lineHeight: 1.25 },
        h5: { fontSize: '1.125rem', fontWeight: headingWeight, lineHeight: 1.3 },
        h6: { fontSize: '1rem', fontWeight: 600, lineHeight: 1.4 },
        button: { fontWeight: 600, textTransform: 'none' },
    },
    components: {
        MuiButton: {
            defaultProps: {
                disableElevation: true,
            },
            styleOverrides: {
                root: {
                    minHeight: 44,
                    borderRadius: 10,
                    paddingInline: 16,
                }
            }
        },
        MuiChip: {
            styleOverrides: {
                root: {
                    borderRadius: 8,
                    fontWeight: 600,
                }
            }
        },
        MuiDialog: {
            styleOverrides: {
                paper: {
                    borderRadius: 16,
                    padding: 8,
                }
            }
        },
        MuiOutlinedInput: {
            styleOverrides: {
                root: {
                    backgroundColor: '#ffffff',
                    minHeight: 48,
                },
                notchedOutline: {
                    borderColor: '#cdd5e3',
                }
            }
        },
        MuiInputLabel: {
            styleOverrides: {
                outlined: {
                    // Centers the label in the taller inputs
                    '&.MuiInputLabel-sizeSmall:not(.MuiInputLabel-shrink)': {
                        transform: 'translate(14px, 12px) scale(1)',
                    },
                }
            }
        },
        MuiToggleButtonGroup: {
            styleOverrides: {
                root: {
                    backgroundColor: '#e9eef7',
                    padding: 4,
                }
            }
        },
        MuiToggleButton: {
            styleOverrides: {
                root: {
                    border: 0,
                    borderRadius: '9px !important',
                    minHeight: 40,
                    paddingInline: 14,
                    color: '#4a5674',
                    whiteSpace: 'nowrap',
                    '&.Mui-selected, &.Mui-selected:hover': {
                        backgroundColor: '#ffffff',
                        color: '#2c4b87',
                    },
                }
            }
        },
    }
});
