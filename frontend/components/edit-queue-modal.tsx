"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Paciente, EstadoPaciente } from "@/types";
import { Plus, Trash2, Save, GripVertical, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

// ── Tipos internos ──────────────────────────────────────────

interface EditRow {
  /** Clave estable para React key y errores */
  _key: string;
  id: number;
  numeroAtencion: string;
  ventanilla: string;
  estado: EstadoPaciente;
}

// Generador de IDs temporales para filas nuevas
let _tempId = 9000;
const tempId = () => String(++_tempId);

// ── Helpers de estilo ───────────────────────────────────────

const INPUT_BASE =
  "h-9 rounded-lg border px-3 py-2 text-sm font-mono font-semibold outline-none " +
  "transition-colors focus:ring-2 focus:ring-[var(--teal)] bg-background w-full";

const estadoColor: Record<EstadoPaciente, { bg: string; text: string }> = {
  pendiente: { bg: "oklch(0.94 0.06 185)", text: "var(--teal)" },
  actual:    { bg: "var(--gold-light)",    text: "var(--gold)" },
  completado:{ bg: "var(--muted)",         text: "var(--muted-foreground)" },
};

// ── Props del componente ────────────────────────────────────

interface EditQueueModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cola: Paciente[];
  onSave: (newCola: Paciente[]) => void;
}

// ── Componente ──────────────────────────────────────────────

export function EditQueueModal({
  open,
  onOpenChange,
  cola,
  onSave,
}: EditQueueModalProps) {
  const [rows, setRows] = useState<EditRow[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Pre-cargar datos al abrir
  useEffect(() => {
    if (open) {
      setRows(
        cola.map((p) => ({
          _key: String(p.id),
          id: p.id,
          numeroAtencion: p.numeroAtencion,
          ventanilla: p.ventanilla,
          estado: p.estado,
        })),
      );
      setErrors({});
    }
  }, [open, cola]);

  // ── Mutaciones de filas ──────────────────────────────────

  const addRow = () => {
    const key = tempId();
    setRows((prev) => [
      ...prev,
      {
        _key: key,
        id: parseInt(key),
        numeroAtencion: "",
        ventanilla: "",
        estado: "pendiente",
      },
    ]);
  };

  const removeRow = (key: string) =>
    setRows((prev) => prev.filter((r) => r._key !== key));

  const updateField = <K extends keyof Omit<EditRow, "_key">>(
    key: string,
    field: K,
    value: EditRow[K],
  ) => {
    setRows((prev) =>
      prev.map((r) => (r._key === key ? { ...r, [field]: value } : r)),
    );
    setErrors((prev) => {
      const next = { ...prev };
      delete next[`${key}.${field}`];
      return next;
    });
  };

  // ── Validación ───────────────────────────────────────────

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    rows.forEach((r) => {
      if (!r.numeroAtencion.trim())
        errs[`${r._key}.numeroAtencion`] = "Requerido";
      if (!r.ventanilla.trim())
        errs[`${r._key}.ventanilla`] = "Requerido";
    });
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // ── Guardar ──────────────────────────────────────────────

  const handleSave = () => {
    if (!validate()) return;
    const newCola: Paciente[] = rows.map((r, i) => ({
      id: i + 1,
      numeroAtencion: r.numeroAtencion.trim(),
      ventanilla: r.ventanilla.trim(),
      estado: r.estado,
    }));
    onSave(newCola);
    onOpenChange(false);
  };

  const hasErrors = Object.keys(errors).length > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-2xl p-0 overflow-hidden flex flex-col"
        style={{ maxHeight: "92vh" }}
      >
        {/* ── Header ── */}
        <div
          className="px-6 pt-6 pb-4 shrink-0"
          style={{
            background:
              "linear-gradient(135deg, var(--teal-light) 0%, var(--background) 100%)",
            borderBottom: "1px solid var(--border)",
          }}
        >
          <DialogHeader>
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              <span
                className="flex h-7 w-7 items-center justify-center rounded-lg text-white text-xs font-bold"
                style={{ background: "var(--teal)" }}
              >
                {rows.length}
              </span>
              Editar Cola de Pacientes
            </DialogTitle>
            <DialogDescription className="text-xs">
              Modifica, agrega o elimina pacientes. Los cambios se aplican al
              guardar.
            </DialogDescription>
          </DialogHeader>
        </div>

        {/* ── Cuerpo (scrollable) ── */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-2 scrollbar-thin">
          {/* Encabezados */}
          <div className="grid grid-cols-[1fr_80px_110px_36px] gap-2 px-1 mb-1">
            {["Nº Atención", "Ventanilla", "Estado", ""].map((h) => (
              <span
                key={h}
                className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground"
              >
                {h}
              </span>
            ))}
          </div>

          {/* Lista vacía */}
          {rows.length === 0 && (
            <div
              className="flex flex-col items-center justify-center py-10 gap-3 rounded-xl"
              style={{
                background: "var(--muted)",
                border: "1px dashed var(--border)",
              }}
            >
              <AlertCircle className="h-6 w-6 text-muted-foreground opacity-40" />
              <p className="text-sm text-muted-foreground">
                Sin pacientes. Añade uno abajo.
              </p>
            </div>
          )}

          {/* Filas */}
          {rows.map((row, idx) => {
            const numErr = errors[`${row._key}.numeroAtencion`];
            const venErr = errors[`${row._key}.ventanilla`];

            return (
              <div
                key={row._key}
                id={`queue-edit-row-${idx}`}
                className="grid grid-cols-[1fr_80px_110px_36px] gap-2 items-start rounded-xl p-2 transition-colors hover:bg-muted/50"
              >
                {/* Handle decorativo */}
                {/* Nº Atención */}
                <div>
                  <Input
                    id={`row-${row._key}-numAtencion`}
                    value={row.numeroAtencion}
                    onChange={(e) =>
                      updateField(row._key, "numeroAtencion", e.target.value)
                    }
                    placeholder="46958"
                    className={cn(
                      INPUT_BASE,
                      numErr ? "border-red-400 focus:ring-red-400" : "",
                    )}
                    aria-invalid={!!numErr}
                    aria-describedby={
                      numErr ? `err-${row._key}-num` : undefined
                    }
                  />
                  {numErr && (
                    <p
                      id={`err-${row._key}-num`}
                      className="mt-0.5 text-[10px] text-red-500"
                    >
                      {numErr}
                    </p>
                  )}
                </div>

                {/* Ventanilla */}
                <div>
                  <Input
                    id={`row-${row._key}-ventanilla`}
                    value={row.ventanilla}
                    onChange={(e) =>
                      updateField(row._key, "ventanilla", e.target.value)
                    }
                    placeholder="1"
                    className={cn(
                      INPUT_BASE,
                      "text-center",
                      venErr ? "border-red-400 focus:ring-red-400" : "",
                    )}
                    aria-invalid={!!venErr}
                  />
                  {venErr && (
                    <p className="mt-0.5 text-[10px] text-red-500 text-center">
                      {venErr}
                    </p>
                  )}
                </div>

                {/* Estado */}
                <select
                  id={`row-${row._key}-estado`}
                  value={row.estado}
                  onChange={(e) =>
                    updateField(row._key, "estado", e.target.value as EstadoPaciente)
                  }
                  className="h-9 w-full rounded-lg border border-[var(--border)] px-2 py-1 text-xs font-semibold outline-none focus:ring-2 focus:ring-[var(--teal)] transition-colors cursor-pointer"
                  style={{
                    background: estadoColor[row.estado].bg,
                    color: estadoColor[row.estado].text,
                  }}
                >
                  <option value="pendiente">Pendiente</option>
                  <option value="actual">Actual</option>
                  <option value="completado">Completado</option>
                </select>

                {/* Eliminar */}
                <button
                  id={`row-${row._key}-delete`}
                  onClick={() => removeRow(row._key)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:text-red-500 hover:bg-red-50 transition-colors"
                  aria-label={`Eliminar paciente ${row.numeroAtencion}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>

        {/* ── Footer ── */}
        <div
          className="px-6 pt-4 pb-6 space-y-3 shrink-0"
          style={{ borderTop: "1px solid var(--border)" }}
        >
          {/* Error global */}
          {hasErrors && (
            <div
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium"
              style={{
                background: "oklch(0.96 0.04 27)",
                color: "oklch(0.45 0.18 27)",
                border: "1px solid oklch(0.65 0.18 27)",
              }}
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              Revisa los campos resaltados antes de guardar.
            </div>
          )}

          {/* Añadir paciente */}
          <button
            id="add-patient-row-button"
            onClick={addRow}
            className="flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition-all hover:scale-[1.01] active:scale-[0.99]"
            style={{
              background: "var(--teal-light)",
              color: "var(--teal)",
              border: "1px dashed var(--teal)",
            }}
          >
            <Plus className="h-4 w-4" />
            Añadir paciente
          </button>

          {/* Acciones */}
          <div className="flex gap-3">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button
              id="save-queue-button"
              className="flex-1 font-semibold"
              onClick={handleSave}
              style={{ background: "var(--teal)", color: "white" }}
            >
              <Save className="h-4 w-4 mr-2" />
              Guardar cambios
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
