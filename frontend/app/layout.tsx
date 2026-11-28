import { Barlow, Barlow_Condensed } from 'next/font/google';
import './globals.css';
import Providers from './providers';

// Barlow: inspirada en señalética vial y patentes. Condensada solo para marca y títulos del login.
const texto = Barlow({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--fuente-texto', display: 'swap' });
const marca = Barlow_Condensed({ subsets: ['latin'], weight: ['500', '600', '700'], variable: '--fuente-marca', display: 'swap' });

export const metadata = {
  title: 'GearCore',
  description: 'El núcleo operativo de tu taller',
  manifest: '/manifest.json',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var theme = localStorage.getItem('gearcore-theme');
                if (!theme) {
                  theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
                }
                document.documentElement.setAttribute('data-theme', theme);
              } catch (e) {}
            `,
          }}
        />
      </head>
      <body className={`${texto.variable} ${marca.variable}`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
