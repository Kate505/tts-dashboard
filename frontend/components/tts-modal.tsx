"use client";

import { useState, useRef, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { TTSStatus, TTSRequest, TTSResponse } from "@/types";
import {
  Mic,
  Loader2,
  Volume2,
  AlertCircle,
  CheckCircle2,
  Send,
  RefreshCw,
  RotateCcw,
} from "lucide-react";
import { cn } from "@/lib/utils";

// ============================================================
// Constantes
// ============================================================

const API_URL =
  process.env.NEXT_PUBLIC_TTS_API_URL ?? "http://localhost:8000/api/generate-audio";

// ============================================================
// Sub-componente: Indicador de estado
// ============================================================

interface StatusIndicatorProps {
  status: TTSStatus;
  errorMessage?: string;
}

function StatusIndicator({ status, errorMessage }: StatusIndicatorProps) {
  if (status === "idle") return null;

  const config = {
    loading: {
      icon: <Loader2 className="h-4 w-4 animate-spin" />,
      text: "Generando audio con Qwen 3 TTS...",
      className: "text-[var(--teal)] bg-[var(--teal-glow)]",
    },
    playing: {
      icon: <Volume2 className="h-4 w-4 animate-pulse" />,
      text: "Reproduciendo audio",
      className: "text-blue-400 bg-blue-400/10",
    },
    error: {
      icon: <AlertCircle className="h-4 w-4" />,
      text: errorMessage ?? "Error desconocido",
      className: "text-rose-400 bg-rose-400/10",
    },
  } as const;

  const { icon, text, className } = config[status];

  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-all",
        className,
      )}
    >
      {icon}
      <span>{text}</span>
    </div>
  );
}

// ============================================================
// Sub-componente: Visualizador de onda de audio
// ============================================================

function AudioWave({ active }: { active: boolean }) {
  return (
    <div className="flex items-center justify-center gap-0.75 h-8">
      {Array.from({ length: 12 }).map((_, i) => (
        <span
          key={i}
          className={cn(
            "w-0.75 rounded-full bg-(--teal) transition-all duration-300",
            active ? "animate-pulse" : "h-1 opacity-30",
          )}
          style={
            active
              ? {
                  height: `${8 + Math.sin((i / 12) * Math.PI) * 20}px`,
                  animationDelay: `${i * 80}ms`,
                  animationDuration: `${600 + i * 50}ms`,
                }
              : {}
          }
        />
      ))}
    </div>
  );
}

// ============================================================
// Componente Principal: Modal TTS
// ============================================================

interface TTSModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TTSModal({ open, onOpenChange }: TTSModalProps) {
  const [text, setText] = useState("");
  const [status, setStatus] = useState<TTSStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | undefined>();
  const [lastAudioBase64, setLastAudioBase64] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // ---- Reset al cerrar el modal ----
  const handleOpenChange = useCallback(
    (open: boolean) => {
      if (!open) {
        // Parar audio si está reproduciendo
        audioRef.current?.pause();
        audioRef.current = null;
        abortRef.current?.abort();
        setStatus("idle");
        setErrorMessage(undefined);
        // NO reseteamos lastAudioBase64 para poder repetir si se reabre
      }
      onOpenChange(open);
    },
    [onOpenChange],
  );

  // ---- Reproducir audio desde Base64 ----
  const playBase64Audio = useCallback((base64: string) => {
    // Limpiar audio anterior
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }

    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }

    const blob = new Blob([bytes], { type: "audio/wav" });
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    audioRef.current = audio;

    audio.onplay = () => setStatus("playing");
    audio.onended = () => {
      setStatus("idle");
      URL.revokeObjectURL(url);
    };
    audio.onerror = () => {
      setStatus("error");
      setErrorMessage("Error al reproducir el audio.");
      URL.revokeObjectURL(url);
    };

    audio.play().catch(() => {
      setStatus("error");
      setErrorMessage("El navegador bloqueó la reproducción automática.");
    });
  }, []);

  // ---- Enviar petición TTS ----
  const handleSubmit = useCallback(async () => {
    const trimmed = text.trim();
    if (!trimmed || status === "loading") return;

    setStatus("loading");
    setErrorMessage(undefined);

    abortRef.current = new AbortController();

    const payload: TTSRequest = {
      text: trimmed,
      speaker: "Vivian",
      temperature: 0.65,
    };

    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: abortRef.current.signal,
      });

      if (!res.ok) {
        const detail = await res
          .json()
          .then((d) => d.detail)
          .catch(() => `HTTP ${res.status}`);
          setStatus("error");
          setErrorMessage(detail ?? `HTTP ${res.status}`);
          return;
      }

      const data: TTSResponse = await res.json();

      if (!data.audio_base64) {
          setStatus("error");
          setErrorMessage("La respuesta no contiene audio_base64.");
          return;
      }

      setLastAudioBase64(data.audio_base64);
      playBase64Audio(data.audio_base64);
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      setStatus("error");
      setErrorMessage((err as Error).message ?? "Error de conexión con la API");
    }
  }, [text, status, playBase64Audio]);

  // ---- Repetir último audio sin re-petición al backend ----
  const handleReplay = useCallback(() => {
    if (!lastAudioBase64 || status === "loading" || status === "playing") return;
    audioRef.current?.pause();
    audioRef.current = null;
    playBase64Audio(lastAudioBase64);
  }, [lastAudioBase64, status, playBase64Audio]);

  const canSubmit = text.trim().length > 0 && status !== "loading";

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="max-w-lg border-border bg-card p-0 overflow-hidden"
        style={{ borderColor: "oklch(1 0 0 / 12%)" }}
      >
        {/* Header con gradiente */}
        <div className="relative px-6 pt-6 pb-4">
          <div
            className="absolute inset-0 opacity-20"
            style={{
              background:
                "linear-gradient(135deg, var(--teal) 0%, transparent 60%)",
            }}
          />
          <DialogHeader className="relative">
            <div className="flex items-center gap-3 mb-1">
              <div
                className="flex h-9 w-9 items-center justify-center rounded-xl"
                style={{ background: "var(--teal-glow)", border: "1px solid var(--teal)" }}
              >
                <Mic className="h-4 w-4 text-(--teal)" />
              </div>
              <div>
                <DialogTitle className="text-base font-semibold text-foreground">
                  Prueba TTS — Qwen 3
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Genera y reproduce síntesis de voz desde el backend
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
        </div>

        {/* Cuerpo */}
        <div className="px-6 pb-6 space-y-4">
          {/* Visualizador */}
          <div
            className="rounded-xl p-3 flex items-center justify-center"
            style={{
              background: "oklch(1 0 0 / 3%)",
              border: "1px solid oklch(1 0 0 / 8%)",
            }}
          >
            <AudioWave active={status === "playing"} />
          </div>

          {/* Textarea */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-muted-foreground tracking-wide uppercase">
              Texto a sintetizar
            </label>
            <Textarea
              id="tts-text-input"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Escribe el texto que deseas convertir a voz..."
              rows={4}
              className="resize-none text-sm leading-relaxed"
              style={{
                background: "oklch(1 0 0 / 5%)",
                border: "1px solid oklch(1 0 0 / 12%)",
              }}
              disabled={status === "loading"}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
            />
          </div>

          {/* Indicador de estado */}
          <StatusIndicator status={status} errorMessage={errorMessage} />

          {/* Botones de acción */}
          <div className="flex gap-2 pt-1">
            {status === "playing" && (
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => {
                  audioRef.current?.pause();
                  setStatus("idle");
                }}
              >
                <CheckCircle2 className="h-4 w-4 mr-2" />
                Detener
              </Button>
            )}
            {status === "error" && (
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => {
                  setStatus("idle");
                  setErrorMessage(undefined);
                }}
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Reintentar
              </Button>
            )}
            {/* Botón Volver a reproducir: visible cuando hay audio previo y no está cargando/reproduciendo */}
            {lastAudioBase64 && status === "idle" && (
              <Button
                id="tts-replay-button"
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={handleReplay}
              >
                <RotateCcw className="h-4 w-4 mr-2" />
                Volver a reproducir
              </Button>
            )}
            <Button
              id="tts-submit-button"
              onClick={handleSubmit}
              disabled={!canSubmit}
              className="flex-1 font-semibold"
              style={{
                background: canSubmit ? "var(--teal)" : undefined,
                color: canSubmit ? "var(--primary-foreground)" : undefined,
              }}
            >
              {status === "loading" ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Generando...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4 mr-2" />
                  Sintetizar voz
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
