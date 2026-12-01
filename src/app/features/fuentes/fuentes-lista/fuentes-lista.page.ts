import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { ROLES_GESTION } from '@app/core/config/roles';
import type { EstadoFuente, Fuente } from '@app/core/models/fuente.models';
import { AuthService } from '@app/core/services/auth.service';
import { FuentesService } from '@app/core/services/fuentes.service';
import { mensajeApi } from '@app/shared/utils/api-error';
import { FuenteCargasComponent } from '../fuente-cargas/fuente-cargas.component';
import { FuenteFormComponent } from '../fuente-form/fuente-form.component';
import { FiltroEstado, filtrarFuentes } from '../fuentes.utils';

@Component({
  selector: 'app-fuentes-lista',
  imports: [FuenteCargasComponent, FuenteFormComponent],
  templateUrl: './fuentes-lista.page.html',
  styleUrl: './fuentes-lista.page.scss',
})
export class FuentesListaPage implements OnInit {
  private readonly api = inject(FuentesService);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly fuentes = signal<Fuente[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly texto = signal('');
  protected readonly estado = signal<FiltroEstado>('activa');
  /** Mensaje de exito (llega del formulario en el estado de la navegacion, o de activar/desactivar). */
  protected readonly aviso = signal<string | null>(null);

  /** Fuente que esta pidiendo confirmacion para desactivarse. */
  protected readonly confirmandoId = signal<number | null>(null);
  /** Fuente cuyo cambio de estado esta en curso. */
  protected readonly cambiandoId = signal<number | null>(null);
  /** Error del ultimo cambio de estado, con la fuente a la que pertenece. */
  protected readonly errorAccion = signal<{ id: number; mensaje: string } | null>(null);

  protected readonly esGestion = computed(() => ROLES_GESTION.includes(this.auth.usuario()?.rol ?? ''));
  protected readonly fuenteDelDialogo = computed(() => {
    const id = this.confirmandoId();
    return id === null ? null : (this.fuentes().find((f) => f.id === id) ?? null);
  });
  /** Formulario abierto arriba de la lista: fuente que se edita (o null si es nueva). `clave` lo recrea cada vez que se abre. */
  protected readonly formulario = signal<{ clave: number; id: number | null } | null>(null);
  private contadorFormulario = 0;
  /** True cuando se acaba de crear la fuente y se pidió seguir con la subida de un archivo. */
  protected readonly subidaInicial = signal(false);

  /** Fuente cuyas cargas se están viendo debajo de la tabla. */
  protected readonly seleccionadaId = signal<number | null>(null);
  protected readonly seleccionada = computed(() => {
    const id = this.seleccionadaId();
    return id === null ? null : (this.fuentes().find((f) => f.id === id) ?? null);
  });
  protected readonly visibles = computed(() => filtrarFuentes(this.fuentes(), this.texto(), this.estado()));

  protected readonly filtros: readonly { valor: FiltroEstado; etiqueta: string }[] = [
    { valor: 'todas', etiqueta: 'Todas' },
    { valor: 'activa', etiqueta: 'Activas' },
    { valor: 'inactiva', etiqueta: 'Eliminadas' },
  ];

  ngOnInit(): void {
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.error.set(null);
    this.api.listar().subscribe({
      next: (fuentes) => {
        this.fuentes.set(fuentes);
        this.cargando.set(false);
      },
      error: (e: unknown) => {
        this.error.set(mensajeApi(e, 'No se pudieron cargar las fuentes.'));
        this.cargando.set(false);
      },
    });
  }

  /** Muestra (o esconde) las cargas de la fuente, debajo de la tabla. */
  protected verCargas(id: number): void {
    this.subidaInicial.set(false);
    this.seleccionadaId.set(this.seleccionadaId() === id ? null : id);
    if (this.seleccionadaId() !== null) this.desplazarA('cargas-de-la-fuente');
  }

  /** Abre el formulario arriba de la lista: una fuente nueva (null) o la que se quiere editar. */
  protected abrirFormulario(id: number | null): void {
    this.aviso.set(null);
    this.formulario.set({ clave: ++this.contadorFormulario, id });
    this.desplazarA('formulario-fuente');
  }

  protected cerrarFormulario(): void {
    this.formulario.set(null);
  }

  protected alGuardar({ fuente, subirArchivo }: { fuente: Fuente; subirArchivo: boolean }): void {
    const nueva = !this.fuentes().some((f) => f.id === fuente.id);
    this.fuentes.update((lista) => (nueva ? [...lista, fuente] : lista.map((f) => (f.id === fuente.id ? fuente : f))));
    this.formulario.set(null);
    this.aviso.set(`Fuente "${fuente.nombre}" ${nueva ? 'creada' : 'actualizada'} correctamente.`);

    if (subirArchivo) {
      this.subidaInicial.set(true);
      this.seleccionadaId.set(fuente.id);
      this.desplazarA('cargas-de-la-fuente');
    }
  }

  private desplazarA(id: string): void {
    setTimeout(() => document.getElementById(id)?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }));
  }

  protected alBuscar(evento: Event): void {
    this.texto.set((evento.target as HTMLInputElement).value);
  }

  protected quitarFiltros(): void {
    this.texto.set('');
    this.estado.set('todas');
  }

  protected etiquetaEstado(estado: EstadoFuente): string {
    return estado === 'activa' ? 'Activa' : 'Eliminada';
  }

  protected pedirDesactivar(id: number): void {
    this.errorAccion.set(null);
    this.confirmandoId.set(id);
  }

  protected cancelarConfirmacion(): void {
    this.confirmandoId.set(null);
  }

  protected cambiarEstado(fuente: Fuente, nuevo: EstadoFuente): void {
    if (this.cambiandoId() !== null) return;

    this.errorAccion.set(null);
    this.aviso.set(null);
    this.cambiandoId.set(fuente.id);

    this.api
      .cambiarEstado(fuente.id, nuevo)
      .pipe(
        finalize(() => this.cambiandoId.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (actualizada) => {
          this.fuentes.update((lista) => lista.map((f) => (f.id === actualizada.id ? actualizada : f)));
          this.confirmandoId.set(null);
          this.aviso.set(
            nuevo === 'activa'
              ? `Fuente "${actualizada.nombre}" restaurada.`
              : `Fuente "${actualizada.nombre}" eliminada de la lista. Sus cargas y su historial se conservan.`,
          );
        },
        error: (e: unknown) => {
          this.confirmandoId.set(null);
          this.errorAccion.set({
            id: fuente.id,
            mensaje: mensajeApi(e, 'No se pudo cambiar el estado de la fuente. Inténtalo de nuevo.'),
          });
        },
      });
  }
}