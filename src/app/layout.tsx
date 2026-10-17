import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { AuthProvider } from '@/lib/auth/AuthContext'
import { RegisterSW } from '@/components/register-sw'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Dielsa - Rentec - Dashboard de Activos',
  description: 'Sistema de gestión de instalaciones energéticas multi-plaza',
  themeColor: '#3b82f6',
  icons: [
    { rel: 'icon', type: 'image/svg+xml', sizes: 'any', url: '/icons/icon-192x192.png' },
    { rel: 'apple-touch-icon', sizes: '180x180', url: '/icons/icon-192x192.png' },
    { rel: 'manifest', url: '/manifest.json' },
  ],
  openGraph: {
    images: [
      {
        url: '/icons/icon-512x512.png',
        width: 512,
        height: 512,
        alt: 'Dielsa - Rentec',
      },
    ],
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="es">
      <body className={inter.className}>
        <RegisterSW />
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  )
}