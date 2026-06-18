import { MD3DarkTheme } from 'react-native-paper';

export const theme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: '#00bcd4',
    secondary: '#0097a7',
    background: '#0a1628',
    surface: '#0d1f3c',
    surfaceVariant: '#112244',
    outline: '#1e3a5f',
    onSurface: '#cfd8dc',
    onSurfaceVariant: '#607d8b',
    error: '#e53935',
    warning: '#fb8c00',
    success: '#43a047',
  },
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};
