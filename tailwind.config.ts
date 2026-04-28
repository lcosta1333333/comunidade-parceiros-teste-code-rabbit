import type { Config } from "tailwindcss";

const config = {
  darkMode: ["class"],
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
  ],
  prefix: "",
  theme: {
    container: {
      center: true,
      // Aplicando Device Padding oficial
      padding: {
        DEFAULT: "var(--pad-mobile)",
        md: "var(--pad-tablet)",
        xl: "var(--pad-desktop)",
      },
    },
    // Breakpoints Customizados
    screens: {
      'sm': '375px', // mobile
      'md': '768px', // tablet
      'lg': '1024px',// shadcn compat
      'xl': '1512px',// desktop
    },
    extend: {
      // Cores Primárias exportadas pela Semântica (Shadcn compatibility)
      colors: {
        border: "var(--border)",
        input: "var(--input)",
        ring: "var(--ring)",
        background: "var(--background)",
        foreground: "var(--foreground)",
        black: "var(--clr-black)",
        white: "var(--clr-white)",
        primary: {
          DEFAULT: "var(--primary)",
          foreground: "var(--primary-foreground)",
        },
        secondary: {
          DEFAULT: "var(--secondary)",
          foreground: "var(--secondary-foreground)",
        },
        destructive: {
          DEFAULT: "var(--destructive)",
          foreground: "var(--destructive-foreground)",
        },
        muted: {
          DEFAULT: "var(--muted)",
          foreground: "var(--muted-foreground)",
        },
        accent: {
          DEFAULT: "var(--accent)",
          foreground: "var(--accent-foreground)",
        },
        popover: {
          DEFAULT: "var(--popover)",
          foreground: "var(--popover-foreground)",
        },
        card: {
          DEFAULT: "var(--card)",
          foreground: "var(--card-foreground)",
        },
        // Feedbacks/Alerts extras mapeados pela paleta original
        success: {
          DEFAULT: "var(--success)",
          foreground: "var(--success-foreground)",
        },
        warning: {
          DEFAULT: "var(--warning)",
          foreground: "var(--warning-foreground)",
        },
        info: {
          DEFAULT: "var(--info)",
          foreground: "var(--info-foreground)",
        },
        // Trazendo os próprios primitivos caso haja necessidade de utilitário bruto
        grey: {
          25: "var(--clr-grey-25)",
          50: "var(--clr-grey-50)",
          100: "var(--clr-grey-100)",
          200: "var(--clr-grey-200)",
          300: "var(--clr-grey-300)",
          400: "var(--clr-grey-400)",
          500: "var(--clr-grey-500)",
          600: "var(--clr-grey-600)",
          700: "var(--clr-grey-700)",
        },
        sidebar: {
          DEFAULT: "var(--sidebar-background)",
          foreground: "var(--sidebar-foreground)",
          primary: "var(--sidebar-primary)",
          "primary-foreground": "var(--sidebar-primary-foreground)",
          accent: "var(--sidebar-accent)",
          "accent-foreground": "var(--sidebar-accent-foreground)",
          border: "var(--sidebar-border)",
          ring: "var(--sidebar-ring)",
        },
      },
      
      // Typography: Tamanhos de fonte pareados com Base / Line-height permitidos
      fontSize: {
        '12': ['12px', '16px'],
        '14': ['14px', '20px'],
        '16': ['16px', '24px'],
        '20': ['20px', '32px'],
        '24': ['24px', '32px'],
        '28': ['28px', '40px'],
        '32': ['32px', '40px'],
        '48': ['48px', '56px'],
        '60': ['60px', '72px'],
      },
      fontFamily: {
        poppins: ["var(--font-poppins)", "sans-serif"],
      },
      fontWeight: {
        regular: "400",
        medium: "500",
        semibold: "600",
        bold: "700",
        extrabold: "800",
      },

      // Escala Numérica e Spacing Mapeados para Tailwind spacing utilities (p-, m-, gap-)
      spacing: {
        '0': '0px',
        '25': '1px',
        '50': '2px',
        '100': '4px',
        '200': '8px',
        '300': '12px',
        '400': '16px',
        '500': '20px',
        '600': '24px',
        '700': '28px',
        '800': '32px',
        '900': '40px',
        '1100': '72px',
        '1200': '88px',
        
        // E alias puros nomeados (3xs..4xl)
        '3xs': 'var(--space-3xs)',
        '2xs': 'var(--space-2xs)',
        'xs': 'var(--space-xs)',
        's': 'var(--space-s)',
        'md': 'var(--space-md)',
        'lg': 'var(--space-lg)',
        'xl': 'var(--space-xl)',
        '2xl': 'var(--space-2xl)',
        '3xl': 'var(--space-3xl)',
        '4xl': 'var(--space-4xl)',
        
        // Layout Sizes
        'sidebar': 'var(--sidebar-width)',
      },

      // Curvaturas Puras
      borderRadius: {
        none: '0px',
        xs: "var(--radius-xs)",
        s: "var(--radius-s)",
        m: "var(--radius-m)",
        l: "var(--radius-l)",
        xl: "var(--radius-xl)",
        '2xl': "var(--radius-2xl)",
        '3xl': "var(--radius-3xl)",
        '4xl': "var(--radius-4xl)",
        DEFAULT: "var(--radius)", // Usado por bordas base do UI
      },

      // Borders
      borderWidth: {
        DEFAULT: "var(--border-sm)",
        none: "var(--border-none)",
        sm: "var(--border-sm)",
        md: "var(--border-md)",
        lg: "var(--border-lg)",
      },

      // Shadcn Animations Standard (Opcionais mas úteis)
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
    },
  },
  plugins: [
    require("tailwindcss-animate"),
    require("@tailwindcss/typography")
  ],
} satisfies Config;

export default config;
