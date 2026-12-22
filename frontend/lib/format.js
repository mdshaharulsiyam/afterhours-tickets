export const money = (cents) =>
  '$' + (cents / 100).toLocaleString('en-US', { minimumFractionDigits: cents % 100 ? 2 : 0 })
export const date = (value, options = { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) =>
  new Date(value).toLocaleString('en-US', { timeZone: 'Asia/Dhaka', ...options })
export const time = (value) => date(value, { hour: 'numeric', minute: '2-digit' })
export const photo = (event) => '/photos/' + event.photo + '.jpg'
