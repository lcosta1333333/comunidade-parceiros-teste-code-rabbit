import horizontalColor from '@/assets/logos/horizontal.svg';
import verticalColor from '@/assets/logos/vertical.svg';
import symbolColor from '@/assets/logos/symbol.svg';

import horizontalBw from '@/assets/logos/horizontal-bw.svg';
import verticalBw from '@/assets/logos/vertical-bw.svg';
import symbolBw from '@/assets/logos/symbol-bw.svg';

// Omitido wordmark/woodmark conforme solicitado para solucionar bloqueios no build
export type LogoVariant = "horizontal" | "vertical" | "symbol";
export type LogoTheme = "color" | "bw";

// A tipagem 'any' para o Asset lida com as importações puras do Next.js StaticImageData sem atrito de Typings soltos de config de SVGR.
export const LOGO_MAP: Record<LogoTheme, Record<LogoVariant, any>> = {
  color: {
    horizontal: horizontalColor,
    vertical: verticalColor,
    symbol: symbolColor,
  },
  bw: {
    horizontal: horizontalBw,
    vertical: verticalBw,
    symbol: symbolBw,
  },
};
