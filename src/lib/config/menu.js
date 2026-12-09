const ROLES_INFORMES = ['Administrador', 'Técnico'];

export function modulosConExtras(modulos, usuario) {
  const extra = [{ nombre: 'Tablero', ruta: '/tablero' }];
  if (usuario && ROLES_INFORMES.includes(usuario.rol)) {
    extra.push({ nombre: 'Informes', ruta: '/informes' });
  }
  const rutas = new Set(modulos.map((m) => m.ruta));
  return [...modulos, ...extra.filter((e) => !rutas.has(e.ruta))];
}