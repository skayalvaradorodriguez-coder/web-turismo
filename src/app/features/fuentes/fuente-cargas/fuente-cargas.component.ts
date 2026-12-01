import { Component, DestroyRef, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import type { Carga, DetalleCarga } from '@app/core/models/carga.models';
import type { Fuente } from '@app/core/models/fuente.models';
import { CargasService } from '@app/core/services/cargas.service';
import { mensajeApi } from '@app/shared/utils/api-error';
import { CargaFormPage } from '../../cargas/carga-form/carga-form.page';
import { etiquetaEstadoCarga, formatearPeriodo } from '../../cargas/cargas.utils';

/** Cuántas cargas se muestran de una vez: las más recientes. */
const LIMITE = 20;

/**
 * Las cargas de una fuente y, si la persona puede gestionar, el formulario para subir una nueva
 * sin salir de la pantalla de Fuentes.
 */
@Component({
  selector: 'app-fuente-cargas',
  imports: [RouterLink, CargaFormPage],
  templateUrl: './fuente-cargas.component.html',
  styleUrl: './fuente-cargas.component.scss',
})
export class FuenteCargasComponent {
  private readonly api = inject(CargasService);
  private suscripcion?: Subscription;

  readonly fuente = input.required<Fuente>();
  /** Solo quien gestiona, y solo en una fuente activa, puede subir archivos. */
  readonly puedeSubir = input(false);
  /** Si es true, el formulario de subida aparece abierto desde el principio (por ejemplo, tras crear la fuente). */
  readonly subidaInicial = input(false);

  protected readonly cargas = signal<Carga[]>([]);
  protected readonly total = signal(0);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly subiendo = signal(false);
  protected readonly aviso = signal<string | null>(null);
  /** Número de la última carga creada, para ofrecer abrirla y validarla. */
  protected readonly ultimaId = signal<number | null>(null);

  constructor() {
    // al elegir otra fuente se empieza de cero
    effect(() => {
      const id = this.fuente().id;
      untracked(() => {
        this.subiendo.set(this.subidaInicial() && this.puedeSubir());
        this.aviso.set(null);
        this.ultimaId.set(null);
        this.cargar(id);
      });
    });
    inject(DestroyRef).onDestroy(() => this.suscripcion?.unsubscribe());
  }

  protected reintentar(): void {
    this.cargar(this.fuente().id);
  }

  protected alCrear(detalle: DetalleCarga): void {
    this.subiendo.set(false);
    this.ultimaId.set(detalle.carga.id);
    this.aviso.set(`Carga #${detalle.carga.id} recibida correctamente.`);
    this.cargar(this.fuente().id);
  }

  protected etiquetaEstado(estado: Carga['estado']): string {
    return etiquetaEstadoCarga(estado);
  }

  protected periodo(carga: Carga): string {
    return formatearPeriodo(carga.periodoDesde, carga.periodoHasta);
  }

  protected fechaRegistro(iso: string): string {
    const fecha = new Date(iso);
    return Number.isNaN(fecha.getTime())
      ? ''
      : fecha.toLocaleDateString('es-EC', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  private cargar(fuenteId: number): void {
    this.suscripcion?.unsubscribe();
    this.cargando.set(true);
    this.error.set(null);
    this.suscripcion = this.api.listar({ fuenteId, pagina: 1, limite: LIMITE }).subscribe({
      next: (respuesta) => {
        this.cargas.set(respuesta.cargas);
        this.total.set(respuesta.total);
        this.cargando.set(false);
      },
      error: (e: unknown) => {
        this.error.set(mensajeApi(e, 'No se pudieron cargar las cargas de esta fuente.'));
        this.cargando.set(false);
      },
    });
  }
}
