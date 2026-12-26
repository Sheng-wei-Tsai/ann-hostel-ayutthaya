// Verified against the English and Thai Google Maps listing on 2026-12-26.
// The listing displays a space between the two house-number components.
const placeId = 'ChIJb9uBSRyJHTERoFlaPhipQ90'
const name = 'Unit2 Hostel Ayutthaya'
const phone = '+66 99 002 2486'
const e164 = phone.replaceAll(' ', '')
const street = '77 5, Ho Rattanachai'
const district = 'Phra Nakhon Si Ayutthaya District'
const province = 'Phra Nakhon Si Ayutthaya'
const postalCode = '13000'
const addressEn = `${street}, ${district}, ${province} ${postalCode}, Thailand`
const addressTh = `77 5 ตำบลหอรัตนไชย อำเภอ พระนครศรีอยุธยา จังหวัดพระนครศรีอยุธยา ${postalCode} ไทย`

export const hostel = {
  name, phone, e164, street, district, province, postalCode, placeId,
  tel: `tel:${e164}`,
  whatsapp: `https://wa.me/${e164.slice(1)}`,
  latitude: 14.3570115,
  longitude: 100.5777252,
  maps: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name)}&query_place_id=${placeId}`,
  checkIn: '14:00',
  checkOut: '12:00',
  address: (locale: string) => locale === 'th' ? addressTh : addressEn,
} as const

export function hostelValues(locale: string) {
  return {
    hostelName: hostel.name,
    hostelAddress: hostel.address(locale),
    hostelPhone: hostel.phone,
    checkInTime: hostel.checkIn,
    checkOutTime: hostel.checkOut,
  }
}
