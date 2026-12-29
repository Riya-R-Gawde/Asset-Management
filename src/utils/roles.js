export const isAdmin = (role) => role === 'admin'
export const homeFor = (role) => (role === 'superadmin' ? '/super' : isAdmin(role) ? '/admin' : '/employee')
export const ROLE_NAMES = { superadmin: 'Super admin', admin: 'Administrator', employee: 'Employee' }
