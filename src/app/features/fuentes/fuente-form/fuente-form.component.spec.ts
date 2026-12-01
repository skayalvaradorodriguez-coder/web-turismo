import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { API_URL } from '@app/core/config/api.config';
import type { Fuente } from '@app/core/models/fuente.models';
import { FuenteFormComponent } from './fuente-form.component';

const fuenteGuardada = {
  id: 7, codigo: 'encuesta_feriados', nombre: 'Encuesta', institucion: 'UPSE', descripcion: 'Registros',
  tipoFuente: null, mecanismoAcceso: 'descarga_manual', frecuenciaActualizacion: null, procedencia: null,
  licenciaUso: null, responsable: null, estado: 'activa', creadoPor: 1, creadaEn: '', actualizadaEn: '',
} as Fuente;

function preparar(id: number | null) {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  const fixture = TestBed.createComponent(FuenteFormComponent);
  fixture.componentRef.setInput('fuenteId', id);
  const http = TestBed.inject(HttpTestingController);
  const guardadas: { fuente: Fuente; subirArchivo: boolean }[] = [];
  let canceladas = 0;
  fixture.componentInstance.guardada.subscribe((g) => guardadas.push(g));
  fixture.componentInstance.cancelada.subscribe(() => canceladas++);
  fixture.detectChanges();
  const raiz = fixture.nativeElement as HTMLElement;
  const boton = (texto: string) =>
    Array.from(raiz.querySelectorAll('button')).find((b) => b.textContent?.trim() === texto) as HTMLButtonElement | undefined;
  return { fixture, http, raiz, boton, guardadas, canceladas: () => canceladas, pagina: fixture.componentInstance };
}

describe('FuenteFormComponent (crear)', () => {
  let ctx: ReturnType<typeof preparar>;
  beforeEach(() => {
    ctx = preparar(null);
  });

  it('con datos invalidos no llama a la API y marca los campos', () => {
    ctx.pagina.enviar();
    ctx.http.expectNone(`${API_URL}/fuentes`);
    expect(ctx.pagina.form.controls.nombre.touched).toBe(true);
  });

  it('el codigo solo admite minusculas, numeros y guion bajo', () => {
    const codigo = ctx.pagina.form.controls.codigo;
    codigo.setValue('Encuesta Turistica');
    expect(codigo.errors?.['pattern']).toBeTruthy();
    codigo.setValue('encuesta_feriados');
    expect(codigo.valid).toBe(true);
  });

  it('crea la fuente con los datos limpios y avisa con la fuente guardada', () => {
    ctx.pagina.form.patchValue({ codigo: 'siete_playas', nombre: '  Siete playas ', institucion: 'Dirección de Turismo' });
    ctx.pagina.enviar();

    const peticion = ctx.http.expectOne(`${API_URL}/fuentes`);
    expect(peticion.request.method).toBe('POST');
    expect(peticion.request.body).toMatchObject({ codigo: 'siete_playas', nombre: 'Siete playas', institucion: 'Dirección de Turismo' });
    peticion.flush({ ok: true, data: { fuente: fuenteGuardada } }, { status: 201, statusText: 'Created' });

    expect(ctx.guardadas).toEqual([{ fuente: fuenteGuardada, subirArchivo: false }]);
  });

  it('"Guardar y subir archivo" guarda la fuente y pide seguir con la subida', () => {
    ctx.pagina.form.patchValue({ codigo: 'siete_playas', nombre: 'Siete playas', institucion: 'Dirección de Turismo' });
    ctx.boton('Guardar y subir archivo')?.click();

    ctx.http.expectOne(`${API_URL}/fuentes`).flush({ ok: true, data: { fuente: fuenteGuardada } }, { status: 201, statusText: 'Created' });

    expect(ctx.guardadas[0]?.subirArchivo).toBe(true);
  });

  it('muestra debajo del campo el error que devuelve la API y no avisa', () => {
    ctx.pagina.form.patchValue({ codigo: 'abc', nombre: 'Nombre valido', institucion: 'Inst' });
    ctx.pagina.enviar();

    ctx.http.expectOne(`${API_URL}/fuentes`).flush(
      { ok: false, code: 'VALIDACION', message: 'Datos invalidos', details: [{ campo: 'codigo', mensaje: 'Ya existe una fuente con ese código' }] },
      { status: 422, statusText: 'Unprocessable Entity' },
    );

    expect(ctx.pagina.form.controls.codigo.errors?.['servidor']).toBe(true);
    expect(ctx.guardadas.length).toBe(0);
  });

  it('un error sin detalles se muestra como mensaje general', () => {
    ctx.pagina.form.patchValue({ codigo: 'abc', nombre: 'Nombre valido', institucion: 'Inst' });
    ctx.pagina.enviar();

    ctx.http.expectOne(`${API_URL}/fuentes`).flush(
      { ok: false, code: 'PERMISO_INSUFICIENTE', message: 'No tienes permiso para esta acción' },
      { status: 403, statusText: 'Forbidden' },
    );
    ctx.fixture.detectChanges();

    expect(ctx.raiz.textContent).toContain('No tienes permiso para esta acción');
  });

  it('Cancelar avisa con "cancelada"', () => {
    ctx.boton('Cancelar')?.click();
    expect(ctx.canceladas()).toBe(1);
  });
});

describe('FuenteFormComponent (editar)', () => {
  it('carga la fuente, bloquea el codigo y no lo envia al guardar', () => {
    const { pagina, http, guardadas, boton } = preparar(7);

    http.expectOne(`${API_URL}/fuentes/7`).flush({ ok: true, data: { fuente: fuenteGuardada } });

    expect(pagina.form.controls.nombre.value).toBe('Encuesta');
    expect(pagina.form.controls.mecanismoAcceso.value).toBe('descarga_manual');
    expect(pagina.form.controls.codigo.disabled).toBe(true);
    expect(boton('Guardar y subir archivo')).toBeUndefined();

    pagina.form.patchValue({ nombre: 'Encuesta 2026' });
    pagina.enviar();

    const peticion = http.expectOne(`${API_URL}/fuentes/7`);
    expect(peticion.request.method).toBe('PUT');
    expect(peticion.request.body).not.toHaveProperty('codigo');
    expect(peticion.request.body).toMatchObject({ nombre: 'Encuesta 2026' });
    peticion.flush({ ok: true, data: { fuente: fuenteGuardada } });

    expect(guardadas).toEqual([{ fuente: fuenteGuardada, subirArchivo: false }]);
  });

  it('si la fuente no existe muestra el mensaje de la API y se puede cerrar', () => {
    const { fixture, http, boton, canceladas } = preparar(999);

    http.expectOne(`${API_URL}/fuentes/999`).flush(
      { ok: false, code: 'FUENTE_NO_ENCONTRADA', message: 'La fuente no existe' },
      { status: 404, statusText: 'Not Found' },
    );
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('La fuente no existe');
    boton('Cerrar')?.click();
    expect(canceladas()).toBe(1);
  });
});
