import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { API_URL } from '@app/core/config/api.config';
import type { Carga, DetalleCarga, EstadoCarga } from '@app/core/models/carga.models';
import type { Fuente } from '@app/core/models/fuente.models';
import { CargaFormPage } from '../../cargas/carga-form/carga-form.page';
import { FuenteCargasComponent } from './fuente-cargas.component';

const URL_CARGAS = `${API_URL}/cargas`;
const fuente = (id: number, nombre: string) => ({ id, nombre }) as Fuente;
const carga = (id: number, estado: EstadoCarga, extra: Partial<Carga> = {}): Carga => ({
  id, fuenteId: 7, estructuraId: null, descripcion: null, periodoDesde: '2026-02-14', periodoHasta: '2026-02-17',
  nivelIngreso: 1, estado, motivoRechazo: null, cargadoPor: 1, publicadaPor: null, publicadaEn: null,
  creadaEn: '2026-03-02T15:00:00.000Z', actualizadaEn: '2026-03-02T15:00:00.000Z', ...extra,
});

function preparar(puedeSubir = false) {
  TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
  const fixture = TestBed.createComponent(FuenteCargasComponent);
  fixture.componentRef.setInput('fuente', fuente(7, 'Observatorio'));
  fixture.componentRef.setInput('puedeSubir', puedeSubir);
  const http = TestBed.inject(HttpTestingController);
  fixture.detectChanges();

  const raiz = fixture.nativeElement as HTMLElement;
  const texto = () => raiz.textContent ?? '';
  const pedido = () => http.expectOne((r) => r.url === URL_CARGAS && r.params.get('fuenteId') === '7');
  const responder = (cargas: Carga[], total = cargas.length) => {
    pedido().flush({ ok: true, data: { cargas, total, pagina: 1, limite: 20 } });
    fixture.detectChanges();
  };
  const boton = (etiqueta: string) =>
    Array.from(raiz.querySelectorAll('button')).find((b) => b.textContent?.trim() === etiqueta) as HTMLButtonElement | undefined;
  return { fixture, http, raiz, texto, pedido, responder, boton };
}

describe('FuenteCargasComponent', () => {
  it('pide solo las cargas de esa fuente y muestra "Cargando" mientras espera', () => {
    const { texto, pedido } = preparar();
    expect(texto()).toContain('Cargando las cargas');
    expect(pedido().request.params.get('limite')).toBe('20');
  });

  it('muestra una fila por carga con su período y su estado', () => {
    const { raiz, texto, responder } = preparar();
    responder([carga(10, 'procesada'), carga(11, 'publicada', { descripcion: 'Entrega de marzo' })]);

    expect(raiz.querySelectorAll('.carga').length).toBe(2);
    expect(Array.from(raiz.querySelectorAll('.insignia')).map((e) => e.textContent?.trim())).toEqual(['Procesada', 'Publicada']);
    expect(texto()).toContain('14 feb 2026 – 17 feb 2026');
    expect(texto()).toContain('Entrega de marzo');
    expect(texto()).toContain('2 cargas');
  });

  it('si hay más cargas que las mostradas, lo dice', () => {
    const { texto, responder } = preparar();
    responder([carga(10, 'procesada')], 35);
    expect(texto()).toContain('Se muestran las 1 cargas más recientes de 35');
  });

  it('una fuente sin cargas lo dice y, si se puede subir, invita a subir la primera', () => {
    const { texto, responder } = preparar(true);
    responder([]);
    expect(texto()).toContain('Esta fuente aún no tiene cargas');
    expect(texto()).toContain('Subir archivo');
  });

  it('el botón Subir archivo solo aparece si la persona puede gestionar', () => {
    const sinPermiso = preparar(false);
    sinPermiso.responder([]);
    expect(sinPermiso.boton('Subir archivo')).toBeUndefined();
  });

  it('al pulsar Subir archivo aparece el formulario con la fuente ya elegida, sin pedir las fuentes', () => {
    const { fixture, http, raiz, responder, boton } = preparar(true);
    responder([]);
    boton('Subir archivo')?.click();
    fixture.detectChanges();

    expect(raiz.querySelector('app-carga-form form')).not.toBeNull();
    expect(raiz.querySelector('#fuente')).toBeNull();
    http.expectNone((r) => r.url === `${API_URL}/fuentes`);
  });

  it('al crearse la carga cierra el formulario, avisa y vuelve a pedir la lista', () => {
    const { fixture, raiz, texto, responder, boton, pedido } = preparar(true);
    responder([]);
    boton('Subir archivo')?.click();
    fixture.detectChanges();

    const formulario = fixture.debugElement.query(By.directive(CargaFormPage)).componentInstance as CargaFormPage;
    formulario.creada.emit({ carga: carga(12, 'recibida'), archivos: [], metadatos: [] } as DetalleCarga);
    fixture.detectChanges();

    expect(raiz.querySelector('app-carga-form')).toBeNull();
    expect(texto()).toContain('Carga #12 recibida correctamente');
    expect(texto()).toContain('Ábrela para validarla');
    pedido().flush({ ok: true, data: { cargas: [carga(12, 'recibida')], total: 1, pagina: 1, limite: 20 } });
  });

  it('con subidaInicial el formulario de subida aparece abierto desde el principio', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    const fixture = TestBed.createComponent(FuenteCargasComponent);
    fixture.componentRef.setInput('fuente', fuente(7, 'Observatorio'));
    fixture.componentRef.setInput('puedeSubir', true);
    fixture.componentRef.setInput('subidaInicial', true);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('app-carga-form form')).not.toBeNull();
    http.expectOne((r) => r.url === URL_CARGAS && r.params.get('fuenteId') === '7');
  });

  it('cancelar el formulario lo cierra', () => {
    const { fixture, raiz, responder, boton } = preparar(true);
    responder([]);
    boton('Subir archivo')?.click();
    fixture.detectChanges();
    boton('Cancelar')?.click();
    fixture.detectChanges();

    expect(raiz.querySelector('app-carga-form')).toBeNull();
  });

  it('si la API falla muestra el mensaje y permite reintentar', () => {
    const { fixture, texto, pedido, boton } = preparar();
    pedido().flush({ ok: false, message: 'Sin conexión con la base' }, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();

    expect(texto()).toContain('Sin conexión con la base');
    boton('Reintentar')?.click();
    pedido();
  });
});
