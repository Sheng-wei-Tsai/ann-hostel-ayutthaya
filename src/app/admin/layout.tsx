import '@/styles/globals.css'

export const dynamic = 'force-dynamic'

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>
}
