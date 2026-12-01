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

function preparar(rol = 'admin') {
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
  http.expectOne(`${API_URL}/fuentes`).flush({ ok: true, data: { fuentes: [fuente(1, 'Observatorio')] } });
  fixture.detectChanges();

  const raiz = fixture.nativeElement as HTMLElement;
  const texto = () => raiz.textContent ?? '';
  const boton = (etiqueta: string) =>
    Array.from(raiz.querySelectorAll('button')).find((b) => b.textContent?.trim() === etiqueta) as HTMLButtonElement | undefined;
  const llenarYGuardar = (etiqueta: string) => {
    const f = fixture.debugElement.nativeElement as HTMLElement;
    const set = (id: string, valor: string) => {
      const campo = f.querySelector(`#${id}`) as HTMLInputElement;
      campo.value = valor;
      campo.dispatchEvent(new Event('input'));
    };
    set('codigo', 'siete_playas');
    set('nombre', 'Siete playas');
    set('institucion', 'Dirección de Turismo');
    fixture.detectChanges();
    boton(etiqueta)?.click();
  };
  const respuestaCreada = () =>
    http.expectOne((r) => r.method === 'POST' && r.url === `${API_URL}/fuentes`).flush(
      { ok: true, data: { fuente: fuente(2, 'Siete playas') } },
      { status: 201, statusText: 'Created' },
    );
  return { fixture, http, raiz, texto, boton, llenarYGuardar, respuestaCreada };
}

describe('FuentesListaPage · formulario de fuente en la misma pantalla', () => {
  it('"Nueva fuente" abre el formulario arriba de la lista, sin cambiar de página', () => {
    const { fixture, raiz, boton } = preparar();
    expect(raiz.querySelector('app-fuente-form')).toBeNull();

    boton('Nueva fuente')?.click();
    fixture.detectChanges();

    expect(raiz.querySelector('app-fuente-form form')).not.toBeNull();
    expect(raiz.textContent).toContain('Guardar y subir archivo');
  });

  it('"Editar" abre el formulario con los datos de esa fuente', () => {
    const { fixture, http, raiz } = preparar();
    (raiz.querySelector('[aria-label="Editar Observatorio"]') as HTMLButtonElement).click();
    fixture.detectChanges();

    http.expectOne(`${API_URL}/fuentes/1`).flush({ ok: true, data: { fuente: fuente(1, 'Observatorio') } });
    fixture.detectChanges();

    expect(raiz.querySelector('app-fuente-form')?.textContent).toContain('Editar fuente');
  });

  it('Cancelar cierra el formulario', () => {
    const { fixture, raiz, boton } = preparar();
    boton('Nueva fuente')?.click();
    fixture.detectChanges();
    boton('Cancelar')?.click();
    fixture.detectChanges();

    expect(raiz.querySelector('app-fuente-form')).toBeNull();
  });

  it('"Solo guardar" cierra el formulario, avisa y agrega la fuente a la lista', () => {
    const { fixture, raiz, texto, boton, llenarYGuardar, respuestaCreada } = preparar();
    boton('Nueva fuente')?.click();
    fixture.detectChanges();
    llenarYGuardar('Solo guardar');
    respuestaCreada();
    fixture.detectChanges();

    expect(raiz.querySelector('app-fuente-form')).toBeNull();
    expect(texto()).toContain('Fuente "Siete playas" creada correctamente');
    expect(raiz.querySelectorAll('.fuente').length).toBe(2);
    expect(raiz.querySelector('app-fuente-cargas')).toBeNull();
  });

  it('"Guardar y subir archivo" deja abierto el formulario de subida de la fuente nueva', () => {
    const { fixture, http, raiz, boton, llenarYGuardar, respuestaCreada } = preparar();
    boton('Nueva fuente')?.click();
    fixture.detectChanges();
    llenarYGuardar('Guardar y subir archivo');
    respuestaCreada();
    fixture.detectChanges();

    http
      .expectOne((r) => r.url === `${API_URL}/cargas` && r.params.get('fuenteId') === '2')
      .flush({ ok: true, data: { cargas: [], total: 0, pagina: 1, limite: 20 } });
    fixture.detectChanges();

    expect(raiz.querySelector('app-fuente-cargas')).not.toBeNull();
    expect(raiz.querySelector('app-carga-form form')).not.toBeNull();
  });
});
