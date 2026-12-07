import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
export const metadata = { title: 'CRM', robots: { index: false, follow: false } };

export default function Root({ children }: { children: React.ReactNode }) {
  return <html lang="pt-BR" className={inter.variable}><body>{children}</body></html>;
}
