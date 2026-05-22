import './globals.css'
import { ClerkProvider } from '@clerk/nextjs';
import { dark } from '@clerk/themes';
import { Inter } from 'next/font/google';
import { Analytics } from "@vercel/analytics/react";
import { Providers } from '../providers';

import reactTs from '../../presets/react-ts';
import { Metadata } from 'next';

console.log('here: ', reactTs)

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Cobbles',
  description: 'Code Editor',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <ClerkProvider appearance={{baseTheme: dark}}>
      <html lang="en" className='dark h-full'>
        <head>
        </head>
        <body className={inter.className + ' ' + 'h-full'}>
          <Providers>
            {children}
          </Providers>
          <Analytics />
        </body>
      </html>
    </ClerkProvider>
  )
}
