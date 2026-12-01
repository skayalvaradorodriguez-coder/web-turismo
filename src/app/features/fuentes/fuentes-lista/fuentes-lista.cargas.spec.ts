import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { API_URL } from '@app/core/config/api.config';
import type { Fuente } from '@app/core/models/fuente.models';
import { AuthService } from '@app/core/services/auth.service';
import { FuentesListaPage } from './fuentes-lista.page';

const fuente = (id: number, nombre: string): Fuente =>
  ({ id, codigo: `f_${id}`, nombre, institucion: 'UPSE', estado: 'activa' }) as Fuente;

function preparar(rol: string) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: AuthService, useValue: { usuario: () => ({ rol }) } },
    ],
  });
  const fixture = TestBed.createComponent(FuentesListaPage);
  const http = TestBed.inject(HttpTestingController);
  fixture.detectChanges();
  http.expectOne(`${API_URL}/fuentes`).flush({ ok: true, data: { fuentes: [fuente(1, 'Observatorio'), fuente(2, 'Playas')] } });
  fixture.detectChanges();

  const raiz = fixture.nativeElement as HTMLElement;
  const verCargas = (nombre: string) =>
    raiz.querySelector(`button[aria-label$="cargas de ${nombre}"]`) as HTMLButtonElement | null;
  return { fixture, http, raiz, verCargas };
}

describe('FuentesListaPage · cargas de la fuente', () => {
  it('cada fuente tiene su botón para ver las cargas, y al pulsarlo pide solo las de esa fuente', () => {
    const { fixture, http, raiz, verCargas } = preparar('admin');
    expect(raiz.querySelector('app-fuente-cargas')).toBeNull();

    verCargas('Observatorio')?.click();
    fixture.detectChanges();

    expect(raiz.querySelector('app-fuente-cargas')).not.toBeNull();
    http.expectOne((r) => r.url === `${API_URL}/cargas` && r.params.get('fuenteId') === '1');
  });

  it('volver a pulsar el botón esconde las cargas', () => {
    const { fixture, http, raiz, verCargas } = preparar('admin');
    verCargas('Observatorio')?.click();
    fixture.detectChanges();
    http.expectOne((r) => r.url === `${API_URL}/cargas`);

    verCargas('Observatorio')?.click();
    fixture.detectChanges();
    expect(raiz.querySelector('app-fuente-cargas')).toBeNull();
  });

  it('quien solo consulta ve las cargas pero no el botón de subir archivo', () => {
    const { fixture, http, raiz, verCargas } = preparar('investigador');
    verCargas('Playas')?.click();
    fixture.detectChanges();
    http
      .expectOne((r) => r.url === `${API_URL}/cargas` && r.params.get('fuenteId') === '2')
      .flush({ ok: true, data: { cargas: [], total: 0, pagina: 1, limite: 20 } });
    fixture.detectChanges();

    expect(raiz.textContent).not.toContain('Subir archivo');
  });

  it('un administrador sí ve el botón de subir archivo', () => {
    const { fixture, http, raiz, verCargas } = preparar('admin');
    verCargas('Playas')?.click();
    fixture.detectChanges();
    http
      .expectOne((r) => r.url === `${API_URL}/cargas` && r.params.get('fuenteId') === '2')
      .flush({ ok: true, data: { cargas: [], total: 0, pagina: 1, limite: 20 } });
    fixture.detectChanges();

    expect(raiz.textContent).toContain('Subir archivo');
  });
});
