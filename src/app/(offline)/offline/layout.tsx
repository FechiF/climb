import type { Metadata, Viewport } from 'next'
import { NuqsAdapter } from 'nuqs/adapters/next/app'
import type { ReactNode } from 'react'
import './offline.css'

export const metadata: Metadata = {
  title: 'Saved climbs',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'UPM Climbs' },
  icons: { apple: '/icons/icon-192.png' },
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1 }

/** A separate root layout: no header, no CMS queries, nothing that needs the server. */
export default function OfflineLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <NuqsAdapter>{children}</NuqsAdapter>
      </body>
    </html>
  )
}
