// Quién puede usar las ayudas de prueba (D26).
export const isLocalHost = (hostname) =>
  ['localhost', '127.0.0.1', '[::1]', '::1'].includes(hostname);

export const adminEnabled = ({ hostname, search }) =>
  isLocalHost(hostname) || new URLSearchParams(search).has('admin');
