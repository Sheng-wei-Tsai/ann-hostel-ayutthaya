export const dynamic = 'force-dynamic'

export default function OfflineLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#7B5E1A" />
        <link rel="icon" href="/icons/icon-32x32.png" />
        <title>UNIT 2 — Offline</title>
      </head>
      <body style={{ margin: 0, backgroundColor: '#FDF8EF' }}>
        {children}
      </body>
    </html>
  )
}
