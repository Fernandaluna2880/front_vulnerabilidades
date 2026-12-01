export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Fondo y superficies: carbón cálido, estable y sin sesgo azul.
        ink: {
          950: '#0B0F14',
          900: '#121820',
          850: '#17202A',
          800: '#1D2833',
          700: '#283440',
        },
        // Texto: gris cálido, más legible y menos "interface genérica".
        slate: {
          100: '#E9EDF1',
          200: '#CBD2D8',
          300: '#A9B3BD',
          400: '#8B97A2',
          500: '#6D7985',
          600: '#52606C',
          700: '#3C4854',
          800: '#27313C',
          900: '#171F28',
          950: '#0B0F14',
        },
        // Acción y foco: turquesa profundo (calma + competencia + confianza).
        accent: {
          300: '#7BD3C2',
          400: '#4FC3AE',
          500: '#2F9E8F',
          600: '#247D71',
        },
        // Atención: ámbar apagado (prioridad sin provocar alarma).
        warm: {
          300: '#F0C98A',
          400: '#E6B267',
          500: '#D99A45',
          600: '#B87B31',
        },
        // Urgencia: coral apagado, solo para crítico.
        critical: {
          300: '#F0A0A0',
          400: '#E58080',
          500: '#CC6262',
          600: '#A84B4B',
        },
        // Éxito / estado estable: verde salvia, menos "semáforo".
        sage: {
          300: '#A6D2B8',
          400: '#84BE9B',
          500: '#639C7B',
          600: '#4C7C61',
        },
        // Información: azul apagado.
        info: {
          300: '#A8C7E6',
          400: '#7FA9D2',
          500: '#5C88B5',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        display: ['Iowan Old Style', 'Palatino Linotype', 'Palatino', 'Georgia', 'serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
    },
  },
  plugins: [],
}
