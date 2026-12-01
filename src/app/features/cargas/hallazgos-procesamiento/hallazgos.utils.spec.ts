import { describe, expect, it } from 'vitest';
import { ayudaRegla, etiquetaSeveridad, nombreRegla, ubicacionHallazgo, valorVisible } from './hallazgos.utils';

describe('hallazgos.utils', () => {
  it('nombra la severidad', () => {
    expect(etiquetaSeveridad('error')).toBe('Error');
    expect(etiquetaSeveridad('alerta')).toBe('Alerta');
    expect(etiquetaSeveridad('cambio')).toBe('Cambio');
  });

  it('nombreRegla usa un nombre sencillo para las reglas conocidas', () => {
    expect(nombreRegla('posible_duplicado')).toBe('Posible fila repetida');
    expect(nombreRegla('columna_vacia')).toBe('Columna sin datos');
  });

  it('nombreRegla cambia los guiones bajos por espacios', () => {
    expect(nombreRegla('provincia_distinta_de_santa_elena')).toBe('provincia distinta de santa elena');
    expect(nombreRegla('duplicado')).toBe('duplicado');
  });

  it('ayudaRegla explica qué pasó y qué hacer en una regla conocida', () => {
    const ayuda = ayudaRegla('identificador_repetido', 'texto técnico');
    expect(ayuda.titulo).toBe('Código de encuesta repetido');
    expect(ayuda.significado).not.toContain('texto técnico');
    expect(ayuda.solucion.length).toBeGreaterThan(10);
  });

  it('ayudaRegla usa el mensaje de la plataforma cuando no conoce la regla', () => {
    const ayuda = ayudaRegla('regla_nueva_sin_explicacion', 'Mensaje de la plataforma');
    expect(ayuda.titulo).toBe('regla nueva sin explicacion');
    expect(ayuda.significado).toBe('Mensaje de la plataforma');
    expect(ayuda.solucion).toContain('archivo original');
  });

  it('los cambios automáticos dicen que no hay nada que hacer', () => {
    expect(ayudaRegla('no_aplica_a_faltante', '').solucion).toContain('No tienes que hacer nada');
  });

  it('ubicacionHallazgo dice fila y columna, solo la fila, o el archivo completo', () => {
    expect(ubicacionHallazgo({ fila: 12, columna: 'Provincia' })).toBe('Fila 12 · Provincia');
    expect(ubicacionHallazgo({ fila: 12, columna: null })).toBe('Fila 12');
    expect(ubicacionHallazgo({ fila: null, columna: null })).toBe('Archivo completo');
  });

  it('valorVisible muestra (vacío) para una cadena vacía y deja el resto igual', () => {
    expect(valorVisible('')).toBe('(vacío)');
    expect(valorVisible('GUAYAS')).toBe('GUAYAS');
  });
});