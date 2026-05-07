"use client";

import { useState, useRef, useCallback } from "react";
import {
  getQueueViewByIndex,
  buildAnnouncementText,
  findInitialIndex,
} from "@/lib/queue-utils";
import type { Paciente, ColaPacientes, TTSRequest, TTSResponse } from "@/types";
import { TTSModal } from "@/components/tts-modal";
import { EditQueueModal } from "@/components/edit-queue-modal";
import { cn } from "@/lib/utils";
import {
  Mic,
  Clock,
  CheckCircle,
  Circle,
  ChevronRight,
  Activity,
  Users,
  ChevronRight as NextIcon,
  Volume2,
  Loader2,
  AlertCircle,
  RotateCcw,
  ListChecks,
} from "lucide-react";
import { useEffect } from "react";

// ============================================================
// DATOS MOCK — Reemplazar con fetch/WebSocket en producción
// ============================================================

const MOCK_DATA: ColaPacientes = {
  cola: [
    { id: 1, numeroAtencion: "46956", consultorio: "5", ventanilla: "1", estado: "actual" },
    { id: 2, numeroAtencion: "46957", consultorio: "12", ventanilla: "2", estado: "pendiente" },
    { id: 3, numeroAtencion: "46958", consultorio: "3", ventanilla: "3", estado: "pendiente" },
    { id: 4, numeroAtencion: "46959", consultorio: "7", ventanilla: "1", estado: "pendiente" },
    { id: 5, numeroAtencion: "46960", consultorio: "10", ventanilla: "4", estado: "pendiente" },
    { id: 6, numeroAtencion: "46960", consultorio: "10", ventanilla: "4", estado: "pendiente" },
    { id: 7, numeroAtencion: "46960", consultorio: "10", ventanilla: "4", estado: "pendiente" },
    { id: 8, numeroAtencion: "46960", consultorio: "10", ventanilla: "4", estado: "pendiente" },
    { id: 9, numeroAtencion: "46960", consultorio: "10", ventanilla: "4", estado: "pendiente" },
  ],
};

const API_URL =
  process.env.NEXT_PUBLIC_TTS_API_URL ??
  "http://localhost:8000/api/generate-audio";

// ============================================================
// TTS Helper — reproducir audio desde Base64
// ============================================================

function decodeAndPlayBase64Audio(
  base64: string,
  onPlay: () => void,
  onEnd: () => void,
  onError: (msg: string) => void,
): HTMLAudioElement {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: "audio/wav" });
  const url = URL.createObjectURL(blob);
  const audio = new Audio(url);
  audio.onplay = onPlay;
  audio.onended = () => {
    onEnd();
    URL.revokeObjectURL(url);
  };
  audio.onerror = () => {
    onError("No se pudo reproducir el audio.");
    URL.revokeObjectURL(url);
  };
  audio.play().catch(() => onError("El navegador bloqueó la reproducción automática."));
  return audio;
}

// ============================================================
// Sub-componente: Header
// ============================================================

function DashboardHeader({
  onOpenTTS,
  onOpenEdit,
  totalPendientes,
}: {
  onOpenTTS: () => void;
  onOpenEdit: () => void;
  totalPendientes: number;
}) {
  const [time, setTime] = useState("");
  useEffect(() => {
    const fmt = () =>
      setTime(
        new Date().toLocaleTimeString("es-ES", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
      );
    fmt();
    const id = setInterval(fmt, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <header
      className="flex items-center justify-between px-6 py-4 border-b bg-white"
      style={{ borderColor: "var(--border)" }}
    >
      {/* Logo */}
      <div className="flex items-center gap-3">
        <div
          className="flex h-10 w-10 items-center justify-center rounded-xl"
          style={{ background: "var(--teal-light)", border: "1px solid var(--teal)" }}
        >
          <Activity className="h-5 w-5" style={{ color: "var(--teal)" }} />
        </div>
        <div>
          <h1 className="text-sm font-bold tracking-wide text-foreground">
            SISTEMA DE ATENCIÓN
          </h1>
          <p className="text-[11px] text-muted-foreground">
            Sala de Espera — Hospital Central
          </p>
        </div>
      </div>

      {/* Reloj */}
      <div
        className="hidden md:flex items-center gap-2 font-mono text-lg font-semibold tabular-nums"
        style={{ color: "var(--teal)" }}
      >
        <Clock className="h-4 w-4 opacity-60" />
        {time}
      </div>

      {/* Derecha */}
      <div className="flex items-center gap-3">
        <div
          className="hidden sm:flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium"
          style={{
            background: "var(--muted)",
            border: "1px solid var(--border)",
          }}
        >
          <Users className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="text-muted-foreground">En espera:</span>
          <span className="font-bold text-foreground">{totalPendientes}</span>
        </div>

        {/* Editar Cola */}
        <button
          id="edit-queue-button"
          onClick={onOpenEdit}
          className="flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all duration-200 hover:scale-105 active:scale-95"
          style={{
            background: "var(--muted)",
            border: "1px solid var(--border)",
            color: "var(--foreground)",
          }}
          aria-label="Editar lista de pacientes"
        >
          <ListChecks className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Editar Cola</span>
        </button>

        {/* Prueba TTS */}
        <button
          id="tts-open-button"
          onClick={onOpenTTS}
          className="flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all duration-200 hover:scale-105 active:scale-95"
          style={{
            background: "var(--teal-light)",
            border: "1px solid var(--teal)",
            color: "var(--teal)",
          }}
          aria-label="Abrir modal de prueba TTS"
        >
          <Mic className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Prueba TTS</span>
        </button>
      </div>
    </header>
  );
}

// ============================================================
// Sub-componente: Badge de estado TTS
// ============================================================

type CallState = "idle" | "loading" | "playing" | "error";

function TTSCallBadge({
  state,
  error,
}: {
  state: CallState;
  error?: string;
}) {
  if (state === "idle") return null;

  const map = {
    loading: {
      icon: <Loader2 className="h-3.5 w-3.5 animate-spin" />,
      text: "Generando anuncio de voz...",
      style: {
        background: "var(--teal-light)",
        color: "var(--teal)",
        border: "1px solid var(--teal)",
      },
    },
    playing: {
      icon: <Volume2 className="h-3.5 w-3.5" />,
      text: "Reproduciendo anuncio",
      style: {
        background: "oklch(0.94 0.06 150)",
        color: "oklch(0.35 0.14 150)",
        border: "1px solid oklch(0.6 0.14 150)",
      },
    },
    error: {
      icon: <AlertCircle className="h-3.5 w-3.5" />,
      text: error ?? "Error al generar el audio",
      style: {
        background: "oklch(0.96 0.04 27)",
        color: "oklch(0.45 0.18 27)",
        border: "1px solid oklch(0.65 0.18 27)",
      },
    },
  } as const;

  const { icon, text, style } = map[state];

  return (
    <div
      className="flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all"
      style={style}
    >
      {icon}
      {text}
    </div>
  );
}

// ============================================================
// Sub-componente: Tarjeta del paciente ACTUAL (hero)
// ============================================================

function CurrentPatientCard({ paciente }: { paciente: Paciente }) {
  return (
    <div
      id="current-patient-card"
      className="relative flex flex-col align align-items-center items-center justify-center rounded-3xl p-8 md:p-12 text-center"
      style={{
        background:
          "linear-gradient(135deg, var(--teal-light) 0%, oklch(0.96 0.04 255) 50%, var(--gold-light) 100%)",
        border: "2px solid var(--teal)",
        minHeight: "320px",
        boxShadow: "0 4px 40px var(--teal-glow), 0 1px 4px oklch(0 0 0 / 6%)",
      }}
    >
      {/* Decoración de fondo */}
      <div
        className="absolute -top-12 -right-12 h-56 w-56 rounded-full opacity-20 blur-3xl pointer-events-none"
        style={{ background: "var(--teal)" }}
        aria-hidden="true"
      />
      <div
        className="absolute -bottom-12 -left-12 h-44 w-44 rounded-full opacity-15 blur-3xl pointer-events-none"
        style={{ background: "var(--gold)" }}
        aria-hidden="true"
      />

      {/* Badge ATENDIENDO AHORA */}
      <div
        className="relative mb-6 flex items-center gap-2 rounded-full px-4 py-1.5"
        style={{
          background: "var(--teal)",
          color: "white",
        }}
      >
        <span className="h-2 w-2 rounded-full bg-white animate-pulse" aria-hidden="true" />
        <span className="text-xs font-bold tracking-widest uppercase">
          Atendiendo Ahora
        </span>
      </div>

      {/* Número de atención */}
      <div className="relative space-y-1 mb-6">
        <p className="text-xs font-semibold tracking-[0.3em] text-muted-foreground uppercase">
          Número de Atención
        </p>
        <p
          id="current-numero-atencion"
          className="font-mono font-black tracking-tight animate-number-appear"
          style={{
            fontSize: "clamp(4rem, 12vw, 8rem)",
            color: "var(--teal)",
            lineHeight: 1,
          }}
          aria-live="polite"
          aria-label={`Número de atención ${paciente.numeroAtencion}`}
        >
          {paciente.numeroAtencion}
        </p>
      </div>

      {/* Consultorio + Ventanilla */}
      <div className="relative flex items-center gap-3">
        {/* Consultorio */}
        <div
          className="flex items-center gap-3 rounded-2xl px-5 py-3"
          style={{
            background: "var(--teal-light)",
            border: "1px solid var(--teal)",
          }}
        >
          <ChevronRight className="h-5 w-5" style={{ color: "var(--teal)" }} />
          <div>
            <p className="text-[10px] font-semibold tracking-[0.2em] text-muted-foreground uppercase">
              Consultorio
            </p>
            <p
              id="current-consultorio"
              className="font-mono text-3xl font-black"
              style={{ color: "var(--teal)", lineHeight: 1 }}
              aria-label={`Consultorio ${paciente.consultorio}`}
            >
              {paciente.consultorio}
            </p>
          </div>
        </div>

        {/* Ventanilla */}
        <div
          className="flex items-center gap-3 rounded-2xl px-5 py-3"
          style={{
            background: "var(--gold-light)",
            border: "1px solid var(--gold)",
          }}
        >
          <ChevronRight className="h-5 w-5" style={{ color: "var(--gold)" }} />
          <div>
            <p className="text-[10px] font-semibold tracking-[0.2em] text-muted-foreground uppercase">
              Ventanilla
            </p>
            <p
              id="current-ventanilla"
              className="font-mono text-3xl font-black"
              style={{ color: "var(--gold)", lineHeight: 1 }}
              aria-label={`Ventanilla ${paciente.ventanilla}`}
            >
              {paciente.ventanilla}
            </p>
          </div>
        </div>
      </div>

      <p className="relative mt-5 text-sm text-muted-foreground">
        Por favor diríjase al consultorio indicado
      </p>
    </div>
  );
}

// ============================================================
// Sub-componente: Botón INICIAR LLAMADO
// ============================================================

function StartSessionButton({
  onClick,
  loading,
  disabled,
}: {
  onClick: () => void;
  loading: boolean;
  disabled: boolean;
}) {
  return (
    <button
      id="start-session-button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "group relative flex w-full items-center justify-center gap-3",
        "rounded-2xl px-6 py-5 font-bold text-lg tracking-wide",
        "transition-all duration-200",
        "disabled:cursor-not-allowed disabled:opacity-40",
        !disabled && "hover:scale-[1.02] active:scale-[0.98] animate-pulse-ring",
      )}
      style={{
        background: disabled
          ? "var(--muted)"
          : "linear-gradient(135deg, var(--teal) 0%, oklch(0.52 0.2 255) 100%)",
        color: "white",
        border: "2px solid var(--teal)",
        boxShadow: disabled ? "none" : "0 6px 32px var(--teal-glow)",
      }}
      aria-label="Iniciar el llamado del primer paciente"
    >
      {loading ? (
        <>
          <Loader2 className="h-5 w-5 animate-spin" />
          Generando anuncio...
        </>
      ) : (
        <>
          <Volume2 className="h-5 w-5" />
          Iniciar Llamado
        </>
      )}
    </button>
  );
}

// ============================================================
// Sub-componente: Botón SIGUIENTE PACIENTE
// ============================================================

interface NextPatientButtonProps {
  onClick: () => void;
  disabled: boolean;
  loading: boolean;
  isLast: boolean;
}

function NextPatientButton({
  onClick,
  disabled,
  loading,
  isLast,
}: NextPatientButtonProps) {
  return (
    <button
      id="next-patient-button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "group relative flex w-full items-center justify-center gap-3",
        "rounded-2xl px-6 py-4 font-bold text-base tracking-wide",
        "transition-all duration-200",
        "disabled:cursor-not-allowed disabled:opacity-40",
        !disabled && "hover:scale-[1.02] active:scale-[0.98]",
      )}
      style={
        isLast
          ? {
            background: "var(--muted)",
            color: "var(--muted-foreground)",
            border: "2px solid var(--border)",
          }
          : {
            background: "var(--teal)",
            color: "white",
            border: "2px solid var(--teal)",
            boxShadow: disabled ? "none" : "0 4px 24px var(--teal-glow)",
          }
      }
      aria-label={isLast ? "No hay más pacientes en la cola" : "Llamar siguiente paciente"}
    >
      {loading ? (
        <>
          <Loader2 className="h-5 w-5 animate-spin" />
          Generando anuncio...
        </>
      ) : isLast ? (
        <>
          <CheckCircle className="h-5 w-5" />
          Cola finalizada
        </>
      ) : (
        <>
          <span>Siguiente Paciente</span>
          <NextIcon
            className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-1"
          />
        </>
      )}
    </button>
  );
}

// ============================================================
// Sub-componente: Item de la Cola Lateral
// ============================================================

interface QueueItemProps {
  paciente: Paciente;
  type: "anterior" | "siguiente";
  delay?: number;
}

function QueueItem({ paciente, type, delay = 0 }: QueueItemProps) {
  const isAnterior = type === "anterior";
  return (
    <div
      className="flex items-center gap-3 rounded-xl p-3 transition-all duration-200 hover:scale-[1.02] animate-slide-in-right"
      style={{
        background: isAnterior ? "var(--muted)" : "var(--teal-light)",
        border: isAnterior
          ? "1px solid var(--border)"
          : "1px solid var(--teal)",
        animationDelay: `${delay}ms`,
        opacity: 0,
        animationFillMode: "forwards",
      }}
    >
      <div
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
        style={{
          background: isAnterior ? "var(--border)" : "oklch(0.85 0.1 255)",
        }}
      >
        {isAnterior ? (
          <CheckCircle className="h-4 w-4 text-muted-foreground" />
        ) : (
          <Circle className="h-4 w-4" style={{ color: "var(--teal)" }} />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p
          className="font-mono text-lg font-bold tabular-nums"
          style={{ color: isAnterior ? "var(--muted-foreground)" : "var(--foreground)" }}
        >
          {paciente.numeroAtencion}
        </p>
        <p className="text-[11px] text-muted-foreground">
          Consultorio {paciente.consultorio} · Ventanilla {paciente.ventanilla}
        </p>
      </div>
      <span
        className="shrink-0 rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
        style={
          isAnterior
            ? { background: "var(--border)", color: "var(--muted-foreground)" }
            : {
              background: "var(--teal)",
              color: "white",
            }
        }
      >
        {isAnterior ? "Atendido" : "En espera"}
      </span>
    </div>
  );
}

// ============================================================
// Sub-componente: Barra Lateral
// ============================================================

function QueueSidebar({
  anteriores,
  siguientes,
}: {
  anteriores: Paciente[];
  siguientes: Paciente[];
}) {
  return (
    <aside className="flex flex-col gap-4 h-full" aria-label="Cola de espera">
      {/* Anteriores */}
      <section>
        <h2 className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-[0.15em] text-muted-foreground">
          Anteriores
        </h2>
        {anteriores.length > 0 ? (
          <div className="space-y-2">
            {anteriores.map((p, i) => (
              <QueueItem key={p.id} paciente={p} type="anterior" delay={i * 80} />
            ))}
          </div>
        ) : (
          <div
            className="flex flex-col items-center justify-center rounded-xl py-5 gap-2"
            style={{ background: "var(--muted)", border: "1px dashed var(--border)" }}
          >
            <CheckCircle className="h-5 w-5 text-muted-foreground opacity-40" />
            <p className="text-xs text-muted-foreground text-center">
              Primer turno del día
            </p>
          </div>
        )}
      </section>

      <div style={{ height: "1px", background: "var(--border)" }} aria-hidden="true" />

      {/* Siguientes */}
      <section className="flex-1 flex flex-col overflow-hidden">
        <h2 className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-[0.15em] text-muted-foreground shrink-0">
          Próximos
        </h2>
        {siguientes.length > 0 ? (
          <div className="space-y-2 overflow-hidden">
            {siguientes.map((p, i) => (
              <QueueItem key={p.id} paciente={p} type="siguiente" delay={i * 100} />
            ))}
          </div>
        ) : (
          <div
            className="flex flex-col items-center justify-center rounded-xl py-5 gap-2"
            style={{ background: "var(--muted)", border: "1px dashed var(--border)" }}
          >
            <Circle className="h-4 w-4 text-muted-foreground opacity-40" />
            <p className="text-xs text-muted-foreground">Sin más en espera</p>
          </div>
        )}
      </section>
    </aside>
  );
}

// ============================================================
// COMPONENTE PRINCIPAL
// ============================================================

export default function WaitingRoomDashboard() {
  const [cola, setCola] = useState<Paciente[]>(MOCK_DATA.cola);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [ttsOpen, setTtsOpen] = useState(false);
  const [editQueueOpen, setEditQueueOpen] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [callState, setCallState] = useState<CallState>("idle");
  const [callError, setCallError] = useState<string | undefined>();
  const [lastAnnouncedPatient, setLastAnnouncedPatient] = useState<Paciente | null>(null);
  /** Base64 del último audio generado — se usa para repetir sin llamar al backend */
  const [lastAnnouncedBase64, setLastAnnouncedBase64] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const { anteriores, actual, siguientes } = getQueueViewByIndex(cola, currentIndex);
  const totalPendientes = cola.filter((p) => p.estado === "pendiente").length;
  const isLastPatient = currentIndex >= cola.length - 1;

  // ---- Llamada TTS y reproducción ----
  const playAnnouncement = useCallback(
    async (paciente: Paciente) => {
      // Detener audio previo si sigue sonando
      audioRef.current?.pause();
      audioRef.current = null;

      const text = buildAnnouncementText(paciente);
      const payload: TTSRequest = {
        text,
        speaker: "Vivian",
        temperature: 0.70,
      };

      setCallState("loading");
      setCallError(undefined);

      try {
        const res = await fetch(API_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const detail = await res
            .json()
            .then((d) => d.detail)
            .catch(() => `HTTP ${res.status}`);
          setCallState("error");
          setCallError(detail ?? `HTTP ${res.status}`);
          return;
        }

        const data: TTSResponse = await res.json();
        if (!data.audio_base64) {
          setCallState("error");
          setCallError("Respuesta sin audio_base64");
          return;
        }

        // Guardar el base64 para reproduccion sin re-peticion
        setLastAnnouncedBase64(data.audio_base64);
        setLastAnnouncedPatient(paciente);

        audioRef.current = decodeAndPlayBase64Audio(
          data.audio_base64,
          () => setCallState("playing"),
          () => {
            setCallState("idle");
          },
          (msg) => {
            setCallState("error");
            setCallError(msg);
          },
        );
      } catch (err) {
        setCallState("error");
        setCallError((err as Error).message ?? "Error de conexión con la API");
      }
    },
    [],
  );

  // ---- Repetir último llamado (sin petición al backend) ----
  const handleReplay = useCallback(() => {
    if (!lastAnnouncedBase64 || callState === "loading" || callState === "playing") return;

    // Detener audio previo si sigue sonando
    audioRef.current?.pause();
    audioRef.current = null;

    audioRef.current = decodeAndPlayBase64Audio(
      lastAnnouncedBase64,
      () => setCallState("playing"),
      () => setCallState("idle"),
      (msg) => {
        setCallState("error");
        setCallError(msg);
      },
    );
  }, [lastAnnouncedBase64, callState]);

  // ---- Guardar cola editada ----
  const handleQueueSave = useCallback(
    (newCola: Paciente[]) => {
      setCola(newCola);
      // Recalcular índice: primer "actual", o primero, o 0
      const newIdx = findInitialIndex(newCola);
      setCurrentIndex(Math.min(newIdx, Math.max(0, newCola.length - 1)));
      setLastAnnouncedPatient(null);
      setLastAnnouncedBase64(null);
      setHasStarted(false);        // reiniciar sesión al editar la cola
    },
    [],
  );

  // ---- Iniciar sesión (primer llamado) ----
  const handleStartSession = useCallback(async () => {
    if (cola.length === 0 || callState === "loading") return;
    setCurrentIndex(0);
    setHasStarted(true);
    await playAnnouncement(cola[0]);
  }, [cola, callState, playAnnouncement]);

  // ---- Avanzar al siguiente paciente ----
  const handleNextPatient = useCallback(async () => {
    const nextIdx = currentIndex + 1;
    if (nextIdx >= cola.length) return;
    setCurrentIndex(nextIdx);
    await playAnnouncement(cola[nextIdx]);
  }, [currentIndex, cola, playAnnouncement]);

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* ── Header ── */}
      <DashboardHeader
        onOpenTTS={() => setTtsOpen(true)}
        onOpenEdit={() => setEditQueueOpen(true)}
        totalPendientes={totalPendientes}
      />

      {/* ── Main ── */}
      <main className="flex flex-1 gap-6 p-6 overflow-hidden">
        {/* ── Centro ── */}
        <section className="flex flex-1 flex-col align-items-center justify-center gap-4 min-w-0 overflow-hidden">
          {actual ? (
            <CurrentPatientCard paciente={actual} />
          ) : (
            <div
              className="flex flex-1 flex-col items-center justify-center rounded-3xl gap-3"
              style={{
                background: "var(--muted)",
                border: "2px dashed var(--border)",
                minHeight: "320px",
              }}
            >
              <Activity
                className="h-12 w-12 opacity-20 animate-pulse"
                style={{ color: "var(--teal)" }}
              />
              <p className="text-muted-foreground font-medium">Sin paciente activo</p>
            </div>
          )}

          {/* Estado TTS de llamada automática */}
          <TTSCallBadge state={callState} error={callError} />

          {/* Botón Repetir último llamado */}
          {hasStarted && lastAnnouncedPatient && callState !== "loading" && callState !== "playing" && (
            <button
              id="replay-announcement-button"
              onClick={handleReplay}
              className="flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-3 text-sm font-semibold transition-all duration-200 hover:scale-[1.01] active:scale-[0.99]"
              style={{
                background: "var(--muted)",
                color: "var(--muted-foreground)",
                border: "1px solid var(--border)",
              }}
              aria-label={`Repetir llamado: paciente ${lastAnnouncedPatient.numeroAtencion}`}
            >
              <RotateCcw className="h-4 w-4" />
              <span>
                Repetir llamado —{" "}
                <span className="font-mono font-bold" style={{ color: "var(--teal)" }}>
                  {lastAnnouncedPatient.numeroAtencion}
                </span>
                {" "}· Ventanilla{" "}
                <span className="font-mono font-bold" style={{ color: "var(--gold)" }}>
                  {lastAnnouncedPatient.ventanilla}
                </span>
              </span>
            </button>
          )}

          {/* Botón principal: Iniciar o Siguiente */}
          {!hasStarted ? (
            <StartSessionButton
              onClick={handleStartSession}
              loading={callState === "loading"}
              disabled={cola.length === 0}
            />
          ) : (
            <NextPatientButton
              onClick={handleNextPatient}
              disabled={isLastPatient || callState === "loading"}
              loading={callState === "loading"}
              isLast={isLastPatient}
            />
          )}

          {/* Aviso inferior */}
          {!isLastPatient && (
            <div
              className="rounded-2xl px-6 py-3 text-center"
              style={{
                background: "var(--muted)",
                border: "1px solid var(--border)",
              }}
            >
              <p className="text-sm text-muted-foreground">
                Si su número no aparece en pantalla, por favor espere o consulte
                en recepción
              </p>
            </div>
          )}
        </section>

        {/* ── Sidebar ── */}
        <div
          className="hidden lg:flex w-72 xl:w-80 shrink-0 flex-col rounded-2xl p-4 overflow-hidden"
          style={{
            background: "var(--card)",
            border: "1px solid var(--border)",
          }}
        >
          <QueueSidebar anteriores={anteriores} siguientes={siguientes} />
        </div>
      </main>

      {/* ── Footer ── */}
      <footer
        className="px-6 py-3 border-t bg-white flex items-center justify-between text-[11px] text-muted-foreground"
        style={{ borderColor: "var(--border)" }}
      >
        <span>Sistema de Gestión de Colas v1.0</span>
        <div className="flex items-center gap-1.5">
          <span
            className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-pulse"
            aria-hidden="true"
          />
          <span>En línea</span>
        </div>
      </footer>

      {/* ── Modal TTS manual ── */}
      <TTSModal open={ttsOpen} onOpenChange={setTtsOpen} />

      {/* ── Modal Edición de Cola ── */}
      <EditQueueModal
        open={editQueueOpen}
        onOpenChange={setEditQueueOpen}
        cola={cola}
        onSave={handleQueueSave}
      />
    </div>
  );
}
