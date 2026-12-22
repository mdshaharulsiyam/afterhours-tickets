export const dashboard = (user) => (user?.role === 'admin' ? '/admin' : '/tickets')

export function destination(user, next) {
  if (typeof next !== 'string' || !/^\/(events\/[a-f0-9]{24}|admin(\/(users|payments))?|tickets)(\?.*)?$/.test(next)) {
    return dashboard(user)
  }
  if (next.startsWith('/events/')) return next
  return next.startsWith(dashboard(user)) ? next : dashboard(user)
}
