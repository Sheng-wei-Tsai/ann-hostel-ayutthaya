import Link from 'next/link'
import { Badge } from '@/components/ui/badge'

interface Props {
  code: string
  guestName: string
  checkIn: string
  checkOut: string
  totalThb: number
  status: string
}

const STATUS_BADGE: Record<string, React.ComponentProps<typeof Badge>['variant']> = {
  pending: 'pending',
  confirmed: 'success',
  cancelled: 'error',
  noshow: 'error',
  checkedin: 'celadon',
  checkedout: 'default',
}

export function ReservationRow({ code, guestName, checkIn, checkOut, totalThb, status }: Props) {
  return (
    <tr className="border-b border-sand/50 last:border-0 hover:bg-sand/10 transition-colors text-sm font-body">
      <td className="px-4 py-3">
        <Link
          href={`/admin/reservations/${code}`}
          className="text-brown hover:underline font-mono text-xs"
        >
          {code}
        </Link>
      </td>
      <td className="px-4 py-3 text-charcoal">{guestName}</td>
      <td className="px-4 py-3 text-charcoal">{checkIn}</td>
      <td className="px-4 py-3 text-charcoal">{checkOut}</td>
      <td className="px-4 py-3 text-right tabular-nums text-charcoal">
        ฿{totalThb.toLocaleString()}
      </td>
      <td className="px-4 py-3">
        <Badge variant={STATUS_BADGE[status] ?? 'default'}>{status}</Badge>
      </td>
    </tr>
  )
}
