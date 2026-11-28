import { Barlow, Barlow_Condensed } from 'next/font/google';

// Barlow: inspirada en señalética vial y patentes; solo se carga en el login
const texto = Barlow({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--fuente-texto', display: 'swap' });
const marca = Barlow_Condensed({ subsets: ['latin'], weight: ['600', '700'], variable: '--fuente-marca', display: 'swap' });

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${texto.variable} ${marca.variable}`}>{children}</div>;
}
