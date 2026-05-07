// ============================================================
// lib/queue-utils.ts — Utilidades para procesar la cola
// ============================================================

import type { Paciente, QueueView } from "@/types";

/**
 * Extrae la vista de la cola dado un índice del paciente actual.
 * Devuelve los 2 anteriores (orden DESC) y los 2 siguientes.
 */
export function getQueueViewByIndex(
  cola: Paciente[],
  currentIndex: number,
): QueueView {
  if (currentIndex < 0 || currentIndex >= cola.length) {
    return { anteriores: [], actual: null, siguientes: [] };
  }

  const actual = cola[currentIndex];

  // Hasta 2 anteriores en orden descendente (el más reciente primero)
  const anteriores = cola
    .slice(Math.max(0, currentIndex - 2), currentIndex)
    .reverse();

  // Todos los siguientes (sin límite)
  const siguientes = cola.slice(currentIndex + 1);

  return { anteriores, actual, siguientes };
}

/**
 * Separa cada dígito de un string numérico con espacios para que el TTS
 * los pronuncie uno a uno: "46958" → "4 6 9 5 8".
 */
function digitoPorDigito(numero: string): string {
  return numero.trim().split("").join(" ");
}

/**
 * Construye el texto de anuncio para llamar a un paciente.
 * El número de atención se pronuncia dígito por dígito.
 */
export function buildAnnouncementText(paciente: Paciente): string {
  const numSeparado = digitoPorDigito(paciente.numeroAtencion);
  return (
    `Número de atención: ${numSeparado}. ` +
    `Por favor diríjase al consultorio ${paciente.consultorio}, ventanilla ${paciente.ventanilla}.`
  );
}

/** Retrocompatibilidad: busca el índice por campo `estado === "actual"` */
export function findInitialIndex(cola: Paciente[]): number {
  const idx = cola.findIndex((p) => p.estado === "actual");
  return idx >= 0 ? idx : 0;
}
