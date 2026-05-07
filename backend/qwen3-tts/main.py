import io
import base64
import torch
import soundfile as sf
import numpy as np
import re
import os
import time

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from qwen_tts import Qwen3TTSModel

torch.set_num_threads(4)

app = FastAPI(title="API Qwen TTS Natural - Local Clone")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

print("Cargando modelo Qwen3-TTS...")
model = Qwen3TTSModel.from_pretrained(
    "Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice",
    device_map="cpu",
    dtype=torch.float32,
    attn_implementation="eager",
)
print("¡Modelo listo!")


class AudioRequest(BaseModel):
    text: str
    speaker: str = "Vivian"
    temperature: float = 0.70
    reference_wav_file: str = "../sources/audio-references/reference.wav"

def mejorar_prosodia(texto: str) -> str:
    texto = texto.strip()

    texto = re.sub(r'\s+', ' ', texto)

    # Pausas suaves
    texto = texto.replace(",", ", ")
    texto = texto.replace(";", "; ")

    # Pausas más marcadas
    texto = texto.replace(".", ". ")
    texto = texto.replace(":", ": ")

    # Saltos de línea = pausa real
    texto = re.sub(r'\n+', '. ', texto)

    # Opcional: pausas más humanas
    texto = texto.replace(". ", "... ")

    return texto.strip()


# =========================
# DIVIDIR TEXTO EN CHUNKS
# =========================
def dividir_texto(texto: str, max_len=120):
    frases = re.split(r'(?<=[\.\!\?])\s+', texto)
    chunks = []
    actual = ""

    for frase in frases:
        if len(actual) + len(frase) < max_len:
            actual += " " + frase
        else:
            if actual:
                chunks.append(actual.strip())
            actual = frase

    if actual:
        chunks.append(actual.strip())

    return chunks


# =========================
# GENERAR AUDIO
# =========================
@app.post("/api/generate-audio")
async def generate_audio(request: AudioRequest):
    try:
        # 1. Verificar si el archivo local existe
        if request.reference_wav_file and not os.path.exists(request.reference_wav_file):
            raise HTTPException(
                status_code=404,
                detail=f"No se encontró el archivo local: {request.reference_wav_file}"
            )

        # 2. Mejorar texto (sin tocar números)
        texto_procesado = mejorar_prosodia(request.text)

        # 3. Dividir en partes
        chunks = dividir_texto(texto_procesado)

        audios = []

        with torch.no_grad():
            for chunk in chunks:
                # Preparamos los argumentos base
                kwargs = {
                    "text": chunk,
                    "language": "Spanish",
                    "temperature": request.temperature,
                    "speaker": request.speaker  # <-- Añadido aquí para que nunca falte
                }

                # Si el archivo existe, lo inyectamos para clonar.
                # Si no, usamos el speaker por defecto.
                if request.reference_wav_file and os.path.exists(request.reference_wav_file):
                    # NOTA: Asegúrate de que 'reference_audio' sea el nombre correcto
                    # del parámetro según la documentación de Qwen3TTSModel
                    kwargs["reference_audio"] = request.reference_wav_file
                else:
                    kwargs["speaker"] = request.speaker

                # Generamos el audio
                wavs, sr = model.generate_custom_voice(**kwargs)
                audios.append(wavs[0])

        # 4. Unir audio sin cortes
        audio_final = np.concatenate(audios)

        # =========================
        # GUARDAR LOCALMENTE EN DISCO
        # =========================
        timestamp = int(time.time())
        nombre_archivo = f"audio_{timestamp}.wav"

        # Guardamos físicamente en la carpeta raíz de la API
        sf.write(nombre_archivo, audio_final, sr, format='WAV')

        # =========================
        # EXPORTAR A BASE64 PARA LA RESPUESTA DE LA API
        # =========================
        buffer = io.BytesIO()
        sf.write(buffer, audio_final, sr, format='WAV')
        buffer.seek(0)

        audio_base64 = base64.b64encode(buffer.read()).decode('utf-8')

        # Devolvemos un JSON que contiene *solo* el base64
        return {
            "audio_base64": audio_base64
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))