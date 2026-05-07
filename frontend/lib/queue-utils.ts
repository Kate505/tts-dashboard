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

  // Hasta 2 siguientes
  const siguientes = cola.slice(currentIndex + 1, currentIndex + 3);

  return { anteriores, actual, siguientes };
}

/**
 * Construye el texto de anuncio para llamar a un paciente.
 */
export function buildAnnouncementText(paciente: Paciente): string {
  return (
    `Atención, paciente número ${paciente.numeroAtencion}. ` +
    `Por favor diríjase a la ventanilla ${paciente.ventanilla}.`
  );
}

/** Retrocompatibilidad: busca el índice por campo `estado === "actual"` */
export function findInitialIndex(cola: Paciente[]): number {
  const idx = cola.findIndex((p) => p.estado === "actual");
  return idx >= 0 ? idx : 0;
}
