import { ROLES_CONSULTA, ROLES_GESTION } from './roles';

export interface ItemMenu {
  etiqueta: string;
  ruta: string;
  /** Trazo SVG (viewBox 24x24) del icono. */
  icono: string;
  /** Roles que ven la entrada. Sin roles: la ven todos los usuarios con sesion. */
  roles?: readonly string[];
  /** Otras rutas que también dejan esta entrada marcada (por ejemplo, el detalle de una carga). */
  tambienActivoEn?: readonly string[];
}

/**
 * Entradas del menu lateral. Se agregan aqui a medida que existe cada pantalla
 * Usuarios la ven solo super_admin y admin.
 */
export const MENU: readonly ItemMenu[] = [
  { etiqueta: 'Inicio', ruta: '/home', icono: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10' },
  {
    etiqueta: 'Fuentes y cargas',
    ruta: '/fuentes',
    icono: 'M4 5c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6',
    roles: ROLES_CONSULTA,
    tambienActivoEn: ['/cargas'],
  },
  {
    etiqueta: 'Indicadores',
    ruta: '/indicadores',
    icono: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
    roles: ROLES_CONSULTA,
  },
  {
    etiqueta: 'Usuarios',
    ruta: '/usuarios',
    icono: 'M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM22 21v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8',
    roles: ROLES_GESTION,
  },
];

/** Entradas del menu que puede ver un rol. Un rol desconocido solo ve las entradas sin restriccion. */
export function menuPara(rol: string | undefined): ItemMenu[] {
  return MENU.filter((item) => !item.roles || (rol !== undefined && item.roles.includes(rol)));
}

export { ROLES_CONSULTA, ROLES_GESTION };