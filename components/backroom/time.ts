/** Times are shown in India, whatever the server is set to. */
const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }), hour = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' });
export const when = (iso: string) => { const d = new Date(iso); return `${day.format(d)}, ${hour.format(d)}`; };
