import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { describe, expect, it, vi } from 'vitest';
import { API_URL } from '@app/core/config/api.config';
import type { DetalleCarga } from '@app/core/models/carga.models';
import { CargaFormPage } from './carga-form.page';

const eventoConArchivo = (archivo: File) => ({ target: { files: [archivo] } }) as unknown as Event;

function preparar() {
  TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
  const navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
  const fixture = TestBed.createComponent(CargaFormPage);
  fixture.componentRef.setInput('fuenteFija', 3);
  const http = TestBed.inject(HttpTestingController);
  fixture.detectChanges();
  return { fixture, http, navegar, pagina: fixture.componentInstance, raiz: fixture.nativeElement as HTMLElement };
}

describe('CargaFormPage dentro de otra pantalla', () => {
  it('no pide las fuentes, no muestra el selector de fuente ni el encabezado de página', () => {
    const { http, raiz } = preparar();

    http.expectNone((r) => r.url === `${API_URL}/fuentes`);
    expect(raiz.querySelector('#fuente')).toBeNull();
    expect(raiz.querySelector('form')).not.toBeNull();
    expect(raiz.querySelector('h1')).toBeNull();
  });

  it('envía la fuente fija, avisa con "creada" y no cambia de página', () => {
    const { http, navegar, pagina } = preparar();
    const creadas: DetalleCarga[] = [];
    pagina.creada.subscribe((d) => creadas.push(d));

    pagina.alElegirArchivo(eventoConArchivo(new File(['a,b\n1,2'], 'datos.csv', { type: 'text/csv' })));
    pagina.enviar();
    const peticion = http.expectOne((r) => r.method === 'POST' && r.url === `${API_URL}/cargas`);
    expect((peticion.request.body as FormData).get('fuenteId')).toBe('3');
    peticion.flush({ ok: true, data: { carga: { id: 9 }, archivos: [], metadatos: [] } }, { status: 201, statusText: 'Created' });

    expect(creadas.length).toBe(1);
    expect(creadas[0]?.carga.id).toBe(9);
    expect(navegar).not.toHaveBeenCalled();
  });

  it('Cancelar avisa con "cancelada"', () => {
    const { fixture, pagina, raiz } = preparar();
    let canceladas = 0;
    pagina.cancelada.subscribe(() => canceladas++);
    const cancelar = Array.from(raiz.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Cancelar');
    cancelar?.click();
    fixture.detectChanges();

    expect(canceladas).toBe(1);
  });
});
