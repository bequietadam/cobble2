import './globals.css'
import { Inter } from 'next/font/google';
import { Analytics } from "@vercel/analytics/react";

import reactTs from '../../presets/react-ts';


const inter = Inter({ subsets: ['latin'] })



export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
      <html lang="en" className='dark h-full'>
        <head>
        </head>
        <body className={inter.className + ' ' + 'h-full'}>
            {children}
          <Analytics />
        </body>
      </html>
  )
}
