import type { Metadata } from 'next';
import { Poppins } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/providers/auth-provider';
import { ReactQueryProvider } from '@/providers/query-provider';
import { Toaster } from 'sonner';

const poppins = Poppins({ 
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-poppins',
});

export const metadata: Metadata = {
  title: 'Comunidade Parceiros Promo',
  description: 'A plataforma de conexões, aprendizagem e gamificação dos Parceiros Promo. Acompanhe sua jornada de afiliado, complete missões e suba no ranking.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body suppressHydrationWarning className={`${poppins.variable} font-sans antialiased min-h-screen bg-background overflow-x-hidden`}>
        <ReactQueryProvider>
          <AuthProvider>
            <div id="app-root">
              {children}
            </div>
            <Toaster position="top-right" richColors closeButton />
          </AuthProvider>
        </ReactQueryProvider>
      </body>
    </html>
  );
}
