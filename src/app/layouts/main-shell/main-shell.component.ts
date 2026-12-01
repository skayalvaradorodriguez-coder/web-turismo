import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { ETIQUETA_ROL } from '@app/core/config/roles';
import { type ItemMenu, menuPara } from '@app/core/config/navegacion';
import { AuthService } from '@app/core/services/auth.service';
import { MarcaComponent } from '@app/shared/components/marca/marca.component';
import { ThemeService } from '@app/core/services/theme.service';

const PANTALLA_GRANDE = '(min-width: 900px)';
const CLAVE_MENU = 'pa-menu';

@Component({
  selector: 'app-main-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MarcaComponent],
  templateUrl: './main-shell.component.html',
  styleUrl: './main-shell.component.scss',
})
export class MainShellComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly tema = inject(ThemeService);

  protected readonly usuario = this.auth.usuario;
  private readonly urlActual = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );
  protected readonly menu = computed(() => menuPara(this.usuario()?.rol));
  protected readonly rolEtiqueta = computed(() => {
    const rol = this.usuario()?.rol ?? '';
    return ETIQUETA_ROL[rol] ?? rol;
  });
  protected readonly iniciales = computed(() => {
    const u = this.usuario();
    return u ? `${u.nombres.charAt(0)}${u.apellidos.charAt(0)}`.toUpperCase() : '';
  });

  /**
   * En pantalla grande el menú arranca abierto (o como lo dejó la persona la última vez); en teléfono, cerrado.
   * Guardar la preferencia es solo una comodidad: si el navegador no deja, se ignora.
   */
  protected readonly menuAbierto = signal(this.estadoInicialDelMenu());

  private estadoInicialDelMenu(): boolean {
    if (!window.matchMedia(PANTALLA_GRANDE).matches) return false;
    try {
      return localStorage.getItem(CLAVE_MENU) !== 'cerrado';
    } catch {
      return true;
    }
  }

  /** Una entrada también se marca en las rutas asociadas a ella (por ejemplo, el detalle de una carga). */
  protected asociadaActiva(item: ItemMenu): boolean {
    const url = this.urlActual();
    return (item.tambienActivoEn ?? []).some((r) => url === r || url.startsWith(`${r}/`) || url.startsWith(`${r}?`));
  }

  protected alternarMenu(): void {
    this.menuAbierto.update((abierto) => !abierto);
    if (!window.matchMedia(PANTALLA_GRANDE).matches) return;
    try {
      localStorage.setItem(CLAVE_MENU, this.menuAbierto() ? 'abierto' : 'cerrado');
    } catch {
      /* sin almacenamiento: el menú funciona igual, solo no recuerda la preferencia */
    }
  }

  /** En teléfono el menu es un cajón: se cierra al elegir una opción. */
  protected alNavegar(): void {
    if (!window.matchMedia(PANTALLA_GRANDE).matches) this.menuAbierto.set(false);
  }

  protected cerrarSesion(): void {
    this.auth.logout().subscribe(() => {
      void this.router.navigateByUrl('/login', { replaceUrl: true });
    });
  }
}