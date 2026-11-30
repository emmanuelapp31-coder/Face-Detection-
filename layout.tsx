import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {
  title: 'Emmanuel Face Detection',
  description: 'A private face-detection demo powered by a custom Ultralytics model.'
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
