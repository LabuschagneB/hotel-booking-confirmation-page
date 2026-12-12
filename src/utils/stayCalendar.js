/**
 * Builds an iCalendar (.ics) file for a hotel stay.
 * Times are written in the hotel's local timezone so check-in / check-out
 * show up at the right hour on the guest's calendar.
 */

const encoder = new TextEncoder()

// Europe/Paris (Cassis, France) timezone definition, required by RFC 5545
// when events reference a TZID.
const PARIS_VTIMEZONE = [
  'BEGIN:VTIMEZONE',
  'TZID:Europe/Paris',
  'BEGIN:DAYLIGHT',
  'TZOFFSETFROM:+0100',
  'TZOFFSETTO:+0200',
  'TZNAME:CEST',
  'DTSTART:19700329T020000',
  'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU',
  'END:DAYLIGHT',
  'BEGIN:STANDARD',
  'TZOFFSETFROM:+0200',
  'TZOFFSETTO:+0100',
  'TZNAME:CET',
  'DTSTART:19701025T030000',
  'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU',
  'END:STANDARD',
  'END:VTIMEZONE',
]

/** "2026-04-25" + "15:00" -> "20260425T150000" */
function toIcsLocalDateTime(date, time) {
  return `${date.replaceAll('-', '')}T${time.replace(':', '')}00`
}

/** Current moment in UTC -> "20261211T210500Z" */
function toIcsUtcStamp(date = new Date()) {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
}

/** Escape text values per RFC 5545 section 3.3.11 */
function escapeText(value) {
  return String(value)
    .replaceAll('\\', '\\\\')
    .replaceAll(';', '\\;')
    .replaceAll(',', '\\,')
    .replace(/\r?\n/g, '\\n')
}

/**
 * Fold lines longer than 75 octets (RFC 5545 section 3.1).
 * Splits on whole characters so multi-byte UTF-8 characters are never broken.
 */
function foldLine(line) {
  const parts = []
  let current = ''
  let currentBytes = 0

  for (const char of line) {
    const charBytes = encoder.encode(char).length
    const limit = parts.length === 0 ? 75 : 74 // continuation lines start with a space

    if (currentBytes + charBytes > limit) {
      parts.push(current)
      current = ''
      currentBytes = 0
    }

    current += char
    currentBytes += charBytes
  }

  parts.push(current)
  return parts.join('\r\n ')
}

/**
 * @param {object} stay
 * @param {string} stay.uid            Unique, stable id for the booking
 * @param {string} stay.summary        Event title
 * @param {string} stay.description    Event description
 * @param {string} stay.location       Event location
 * @param {{date: string, time: string}} stay.checkIn   e.g. { date: '2026-04-25', time: '15:00' }
 * @param {{date: string, time: string}} stay.checkOut  e.g. { date: '2026-04-29', time: '11:00' }
 * @returns {string} The .ics file contents
 */
export function buildStayIcs(stay) {
  const tzid = 'Europe/Paris'

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Maison Soleil//Booking Confirmation//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...PARIS_VTIMEZONE,
    'BEGIN:VEVENT',
    `UID:${stay.uid}`,
    `DTSTAMP:${toIcsUtcStamp()}`,
    `DTSTART;TZID=${tzid}:${toIcsLocalDateTime(stay.checkIn.date, stay.checkIn.time)}`,
    `DTEND;TZID=${tzid}:${toIcsLocalDateTime(stay.checkOut.date, stay.checkOut.time)}`,
    `SUMMARY:${escapeText(stay.summary)}`,
    `DESCRIPTION:${escapeText(stay.description)}`,
    `LOCATION:${escapeText(stay.location)}`,
    'STATUS:CONFIRMED',
    'TRANSP:OPAQUE',
    'END:VEVENT',
    'END:VCALENDAR',
  ]

  return lines.map(foldLine).join('\r\n') + '\r\n'
}

/** Triggers a browser download of the .ics file. */
export function downloadIcs(icsContent, filename) {
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
