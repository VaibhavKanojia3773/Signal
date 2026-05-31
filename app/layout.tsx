import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'The Diff — Your Daily Developer Intelligence',
  description: 'A personalized newspaper powered by Coral SQL. Every headline is a cross-source query.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full">
      <body className="h-full">{children}</body>
    </html>
  )
}
