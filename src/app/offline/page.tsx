'use client'

import { hostel } from '@/lib/hostel'
export default function OfflinePage() {
  return (
    <div
      style={{
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#FDF8EF',
        padding: '2rem',
        textAlign: 'center',
        fontFamily: 'system-ui, sans-serif',
        color: '#5A4A33',
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- offline page must not use Next.js image optimization (server endpoint unavailable offline) */}
      <img
        src="/brand/logo-transparent.webp"
        alt="UNIT 2 Hostel"
        style={{ width: 96, height: 96, marginBottom: '1.5rem', objectFit: 'contain' }}
      />

      <h1 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.5rem', color: '#7B5E1A' }}>
        {hostel.name}
      </h1>

      <p style={{ fontSize: '1.1rem', marginBottom: '0.25rem' }}>
        You&apos;re offline / คุณออฟไลน์อยู่ / 您已离线
      </p>

      <p style={{ fontSize: '0.9rem', marginBottom: '2rem', opacity: 0.75, maxWidth: 320 }}>
        Check your connection and try again. For urgent help, reach us on WhatsApp.
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', width: '100%', maxWidth: 280 }}>
        <button
          onClick={() => window.location.reload()}
          style={{
            padding: '0.75rem 1.5rem',
            backgroundColor: '#7B5E1A',
            color: '#FDF8EF',
            border: 'none',
            borderRadius: 8,
            fontSize: '1rem',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Try again
        </button>

        <a
          href={hostel.whatsapp}
          style={{
            padding: '0.75rem 1.5rem',
            backgroundColor: 'transparent',
            color: '#7B5E1A',
            border: '1.5px solid #7B5E1A',
            borderRadius: 8,
            fontSize: '1rem',
            fontWeight: 600,
            textDecoration: 'none',
            display: 'block',
          }}
        >
          WhatsApp us
        </a>
      </div>
    </div>
  )
}
