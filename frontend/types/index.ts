// ============================================================
// types/queue.ts — Tipos de TypeScript para el sistema de cola
// ============================================================

export type EstadoPaciente = "completado" | "actual" | "pendiente";

export interface Paciente {
  id: number;
  numeroAtencion: string;
  ventanilla: string;
  consultorio: string;
  estado: EstadoPaciente;
}

export interface ColaPacientes {
  cola: Paciente[];
}

export interface QueueView {
  /** Los dos pacientes anteriores al actual */
  anteriores: Paciente[];
  /** El paciente siendo atendido ahora */
  actual: Paciente | null;
  /** Los dos pacientes próximos en la fila */
  siguientes: Paciente[];
}

// ============================================================
// types/tts.ts — Tipos para la integración TTS
// ============================================================

export type TTSStatus = "idle" | "loading" | "playing" | "error";

export interface TTSRequest {
  text: string;
  speaker?: string;
  temperature?: number;
  reference_wav_file?: string;
}

export interface TTSResponse {
  audio_base64: string;
}

export interface TTSState {
  status: TTSStatus;
  errorMessage?: string;
}
