import type { Hallazgo, SeveridadHallazgo } from '@app/core/models/procesamiento.models';

export function etiquetaSeveridad(severidad: SeveridadHallazgo): string {
  if (severidad === 'error') return 'Error';
  return severidad === 'cambio' ? 'Cambio' : 'Alerta';
}

/** Explicación de una regla para quien no es técnico: qué pasó y qué puede hacer. */
export interface AyudaRegla {
  /** Nombre corto y claro. */
  titulo: string;
  /** Qué encontró la plataforma, en una o dos frases. */
  significado: string;
  /** Qué puede hacer la persona que subió el archivo. */
  solucion: string;
}

const NADA_QUE_HACER = 'No tienes que hacer nada: la plataforma lo ajustó y conserva el valor original para poder revisarlo.';
const CONSULTAR_FUENTE = 'Confirma con quien entregó el archivo cuál es el dato correcto. Mientras tanto, el archivo original no se ha modificado.';

/** Reglas conocidas, con su explicación en lenguaje sencillo. */
const AYUDA_REGLAS: Record<string, AyudaRegla> = {
  // --- Errores y alertas de la validación ---
  estructura_no_reconocida: {
    titulo: 'No se reconoce el formato del archivo',
    significado: 'Los nombres de las columnas no coinciden con ninguno de los formatos que la plataforma conoce, así que no puede leer el archivo.',
    solucion: 'Comprueba que subiste el archivo correcto, tal como lo entregó la fuente, sin cambiar nombres ni borrar columnas. Si es un tipo de archivo nuevo, pide al administrador que lo registre.',
  },
  identificador_faltante: {
    titulo: 'Falta el código de la encuesta',
    significado: 'Esta fila no tiene el código que identifica a la encuesta, por eso no se usa en los resultados.',
    solucion: 'Mira la fila en el archivo original. Si está vacía o sobra, puedes ignorarla. Si es una encuesta real, pide a la fuente que la corrija y vuelve a subir el archivo.',
  },
  identificador_repetido: {
    titulo: 'Código de encuesta repetido',
    significado: 'Este código ya aparece en otra fila. Se conserva la primera y esta se deja fuera de los resultados.',
    solucion: 'Si es una copia, no hace falta hacer nada. Si son dos encuestas distintas, pide a la fuente que corrija el código y vuelve a subir el archivo.',
  },
  fila_duplicada: {
    titulo: 'Fila repetida',
    significado: 'Esta fila tiene exactamente las mismas respuestas que otra. Se conserva la primera y esta se deja fuera de los resultados.',
    solucion: 'Si es una copia por error, no hace falta hacer nada. Si ambas son encuestas reales, consúltalo con la fuente antes de dar por buena la exclusión.',
  },
  posible_duplicado: {
    titulo: 'Posible fila repetida',
    significado: 'Esta fila tiene las mismas respuestas que otra. No se eliminó, porque dos personas distintas pueden contestar igual.',
    solucion: 'Compara las dos filas. Si son la misma encuesta, avisa a la fuente para que la confirme. Mientras tanto se cuentan las dos.',
  },
  clave_natural_repetida: {
    titulo: 'Dato repetido para la misma fecha',
    significado: 'Ya existe otro registro con la misma combinación de datos (por ejemplo, el mismo establecimiento en la misma fecha). Se conservan los dos.',
    solucion: 'Revisa con la fuente cuál de los dos registros es el correcto.',
  },
  columna_vacia: {
    titulo: 'Columna sin datos',
    significado: 'Ninguna fila trae información en esta columna.',
    solucion: 'Normalmente no es un problema, porque no se usa en los resultados. Si debía traer datos, pide el archivo completo a la fuente.',
  },
  rango_no_reconocido: {
    titulo: 'Gasto que no coincide con las opciones',
    significado: 'El valor escrito no es ninguna de las opciones del cuestionario (por ejemplo, tiene letras o símbolos de más). Se deja tal como vino.',
    solucion: CONSULTAR_FUENTE,
  },
  sexo_combinado: {
    titulo: 'Sexo con más de una opción',
    significado: 'La respuesta trae varias opciones juntas, así que no se puede saber cuál es. Se deja sin respuesta.',
    solucion: NADA_QUE_HACER,
  },
  gasto_total_no_coincide: {
    titulo: 'El gasto total no suma',
    significado: 'El gasto total de esta persona no es la suma de sus gastos por rubro.',
    solucion: 'Revisa la fila con la fuente. Si el total fue una captura equivocada, pide que lo corrijan en su sistema.',
  },
  sin_habitaciones_disponibles: {
    titulo: 'Establecimiento sin habitaciones disponibles',
    significado: 'El establecimiento reporta 0 habitaciones disponibles, por lo que no se puede calcular su ocupación.',
    solucion: 'Pregunta a la fuente si el 0 es correcto o si faltó registrar las habitaciones.',
  },
  ocupadas_mayor_que_disponibles: {
    titulo: 'Más habitaciones ocupadas que disponibles',
    significado: 'Se reportan más habitaciones ocupadas que las que tiene disponibles el establecimiento. Es imposible, así que probablemente es un error de captura.',
    solucion: CONSULTAR_FUENTE,
  },
  ocupacion_no_coincide: {
    titulo: 'La ocupación reportada no coincide',
    significado: 'El porcentaje de ocupación que viene en el archivo es distinto al que sale de dividir habitaciones ocupadas entre disponibles.',
    solucion: 'La plataforma calcula su propio valor y conserva el reportado. Si la diferencia es grande, consúltalo con la fuente.',
  },
  total_turistas_no_coincide: {
    titulo: 'El total de turistas no suma',
    significado: 'Los turistas nacionales más los extranjeros no dan el total reportado.',
    solucion: CONSULTAR_FUENTE,
  },
  tarifa_cero_con_ocupacion: {
    titulo: 'Tarifa 0 con habitaciones ocupadas',
    significado: 'Hay habitaciones ocupadas, pero la tarifa cobrada es 0.',
    solucion: 'Pregunta a la fuente si la tarifa no se registró o si fue gratuita.',
  },
  turistas_sin_habitacion_ocupada: {
    titulo: 'Turistas sin habitaciones ocupadas',
    significado: 'Se reportan turistas, pero 0 habitaciones ocupadas.',
    solucion: CONSULTAR_FUENTE,
  },
  // --- Cambios que hace la plataforma (no requieren acción) ---
  valor_no_numerico: {
    titulo: 'Texto donde iba un número',
    significado: 'Había texto en una columna que debe tener un número, así que se dejó sin respuesta.',
    solucion: NADA_QUE_HACER,
  },
  cero_a_faltante: {
    titulo: 'Cero que significa «sin respuesta»',
    significado: 'En esta columna, un 0 quiere decir que la persona no respondió, no que el valor sea cero. Se marcó como sin respuesta.',
    solucion: NADA_QUE_HACER,
  },
  valor_combinado_a_faltante: {
    titulo: 'Respuesta con varias opciones',
    significado: 'La respuesta combinaba varias opciones y no se puede saber cuál es. Se dejó sin respuesta.',
    solucion: NADA_QUE_HACER,
  },
  no_aplica_a_faltante: {
    titulo: '«No aplica» pasa a sin respuesta',
    significado: 'La calificación decía «No aplica» (por ejemplo, un servicio que la persona no usó). Se marcó como sin respuesta para no contarla como una nota.',
    solucion: NADA_QUE_HACER,
  },
  sin_respuesta_a_faltante: {
    titulo: 'Sin respuesta',
    significado: 'La calificación venía como «sin respuesta». Se marcó como dato faltante.',
    solucion: NADA_QUE_HACER,
  },
  calificacion_fuera_de_rango: {
    titulo: 'Calificación fuera de la escala',
    significado: 'La calificación no está entre 1 y 5, así que se dejó sin respuesta.',
    solucion: NADA_QUE_HACER,
  },
  rango_truncado_completado: {
    titulo: 'Opción de gasto cortada y completada',
    significado: 'La opción venía cortada (por ejemplo «De $51 a $1») y solo coincide con una opción del cuestionario, así que se completó.',
    solucion: NADA_QUE_HACER,
  },
  otro_especifique_a_otro: {
    titulo: 'Opción «Otro» unificada',
    significado: 'La opción «Otro» venía escrita de distintas formas y se unificó.',
    solucion: NADA_QUE_HACER,
  },
  pais_otro_especificado: {
    titulo: 'País tomado de «Especifique»',
    significado: 'La persona marcó «Otro» y escribió su país en otra columna. Se usó ese país.',
    solucion: NADA_QUE_HACER,
  },
  pais_otro_sin_dato: {
    titulo: 'País «Otro» sin especificar',
    significado: 'La persona marcó «Otro» pero no escribió cuál. Se dejó sin respuesta.',
    solucion: NADA_QUE_HACER,
  },
  pais_corregido: {
    titulo: 'País con error de escritura',
    significado: 'El país tenía un error de escritura conocido (por ejemplo, «Ecador») y se corrigió.',
    solucion: NADA_QUE_HACER,
  },
  pais_deducido_de_lugar: {
    titulo: 'País deducido de la ciudad',
    significado: 'En el campo de país se escribió una ciudad conocida, y se cambió por el país al que pertenece.',
    solucion: NADA_QUE_HACER,
  },
  pais_no_reconocido: {
    titulo: 'País no reconocido',
    significado: 'El texto escrito no es un país conocido. Se deja tal como vino.',
    solucion: 'Si te interesa ese dato, confirma con la fuente a qué país se refiere.',
  },
  mayusculas_unificadas: {
    titulo: 'Mayúsculas unificadas',
    significado: 'La misma respuesta venía escrita con distintas mayúsculas y se unificó.',
    solucion: NADA_QUE_HACER,
  },
  campo_calculado: {
    titulo: 'Valor calculado por la plataforma',
    significado: 'La plataforma calculó este valor a partir de otras columnas del archivo.',
    solucion: NADA_QUE_HACER,
  },
};

/** Lo que se muestra cuando la regla no tiene una explicación escrita. */
const AYUDA_GENERICA: Pick<AyudaRegla, 'solucion'> = {
  solucion: 'Revisa ese dato en el archivo original. Si tienes dudas, consúltalo con quien entregó el archivo.',
};

/** Explicación de una regla. Si no la conoce, usa el mensaje de la plataforma y un consejo general. */
export function ayudaRegla(regla: string, mensajeOriginal: string): AyudaRegla {
  const conocida = AYUDA_REGLAS[regla];
  if (conocida) return conocida;
  return {
    titulo: regla.replace(/_/g, ' '),
    significado: mensajeOriginal,
    solucion: AYUDA_GENERICA.solucion,
  };
}

/** Nombre en lenguaje sencillo de una regla. */
export function nombreRegla(regla: string): string {
  return AYUDA_REGLAS[regla]?.titulo ?? regla.replace(/_/g, ' ');
}

/** Donde esta el problema: fila y columna, o el archivo completo si no hay fila. */
export function ubicacionHallazgo(hallazgo: Pick<Hallazgo, 'fila' | 'columna'>): string {
  if (hallazgo.fila === null) return 'Archivo completo';
  return hallazgo.columna ? `Fila ${hallazgo.fila} · ${hallazgo.columna}` : `Fila ${hallazgo.fila}`;
}

/** Una celda vacia tambien es un valor: se muestra como "(vacío)" para que no parezca que falta. */
export function valorVisible(valor: string): string {
  return valor === '' ? '(vacío)' : valor;
}