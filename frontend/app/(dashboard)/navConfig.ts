export type Rol = 'ADMINISTRADOR' | 'RECEPCIONISTA' | 'MECANICO';

export interface NavSubItemConfig {
  id: string;
  href: string;
  label: string;
}

export interface NavItemConfig {
  id: string;
  href: string;
  label: string;
  roles: Rol[];
  // Grupo del menú lateral: el trabajo diario del taller o la administración
  grupo: 'taller' | 'admin';
  children?: NavSubItemConfig[];
}

// Ordenado por uso diario: lo que más se abre va primero
export const NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'dashboard',
    href: '/',
    label: 'Inicio',
    roles: ['ADMINISTRADOR', 'RECEPCIONISTA', 'MECANICO'],
    grupo: 'taller',
  },
  {
    id: 'ordenes-trabajo',
    href: '/ordenes',
    label: 'Órdenes de trabajo',
    roles: ['ADMINISTRADOR', 'RECEPCIONISTA', 'MECANICO'],
    grupo: 'taller',
  },
  {
    id: 'clientes-vehiculos',
    href: '/clientes',
    label: 'Clientes y vehículos',
    roles: ['ADMINISTRADOR', 'RECEPCIONISTA'],
    grupo: 'taller',
  },
  {
    id: 'cotizaciones',
    href: '/cotizaciones',
    label: 'Cotizaciones',
    roles: ['ADMINISTRADOR', 'RECEPCIONISTA'],
    grupo: 'taller',
  },
  {
    id: 'inventario',
    href: '/inventario',
    label: 'Inventario',
    roles: ['ADMINISTRADOR', 'RECEPCIONISTA', 'MECANICO'],
    grupo: 'taller',
  },
  {
    id: 'usuarios-seguridad',
    href: '/usuarios',
    label: 'Usuarios y roles',
    roles: ['ADMINISTRADOR'],
    grupo: 'admin',
  },
  {
    id: 'ajustes',
    href: '/ajustes',
    label: 'Ajustes',
    roles: ['ADMINISTRADOR'],
    grupo: 'admin',
  },
  {
    id: 'auditoria',
    href: '/auditoria',
    label: 'Auditoría',
    roles: ['ADMINISTRADOR'],
    grupo: 'admin',
  },
];

export function getVisibleNavItems(rol: Rol): NavItemConfig[] {
  return NAV_ITEMS.filter((item) => item.roles.includes(rol));
}

export function isRouteAllowed(pathname: string, rol: Rol): boolean {
  if (pathname === '/' || pathname === '/perfil') return true;
  const match = NAV_ITEMS.find((item) => item.href !== '/' && pathname.startsWith(item.href));
  if (!match) return true; // Rutas no listadas en sidebar (ej. perfil) se permiten si está autenticado
  return match.roles.includes(rol);
}

export function getActiveNavHref(pathname: string): string {
  if (pathname === '/') return '/';
  const match = NAV_ITEMS.find((item) => item.href !== '/' && pathname.startsWith(item.href));
  return match ? match.href : pathname;
}

export function getNombreRol(rol: Rol | string | null | undefined): string {
  if (rol === 'ADMINISTRADOR') return 'Administrador';
  if (rol === 'RECEPCIONISTA') return 'Asesor de servicios';
  if (rol === 'MECANICO') return 'Mecánico';
  return rol || 'Sin rol';
}

