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


# Ruta absoluta al audio de referencia (relativa al script)
_SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REFERENCE_WAV = os.path.join(_SCRIPT_DIR, "..", "sources", "audio-references", "reference.wav")

class AudioRequest(BaseModel):
    text: str
    speaker: str = "Vivian"
    # Temperatura baja = voz más estable y menos robótica
    temperature: float = 0.40

def mejorar_prosodia(texto: str) -> str:
    """Prepara el texto para una síntesis de voz más natural y menos robótica."""
    texto = texto.strip()

    # Normalizar espacios múltiples
    texto = re.sub(r'\s+', ' ', texto)

    # Saltos de línea → pausa real
    texto = re.sub(r'\n+', '. ', texto)

    # Añadir respiro natural después de comas y puntos y coma
    texto = re.sub(r',(?!\s)', ', ', texto)
    texto = re.sub(r';(?!\s)', '; ', texto)

    # Un solo espacio después de puntos (sin triplicar puntos)
    texto = re.sub(r'\.(?!\s|$)', '. ', texto)

    # Limpiar espacios sobrantes
    texto = re.sub(r'\s+', ' ', texto).strip()

    return texto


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
        # 1. Siempre usamos el audio de referencia fijo
        ref_wav = os.path.normpath(REFERENCE_WAV)
        if not os.path.exists(ref_wav):
            raise HTTPException(
                status_code=404,
                detail=f"No se encontró el audio de referencia: {ref_wav}"
            )

        # 2. Mejorar texto para síntesis más natural
        texto_procesado = mejorar_prosodia(request.text)

        # 3. Dividir en partes manejables
        chunks = dividir_texto(texto_procesado)

        audios = []

        with torch.no_grad():
            for chunk in chunks:
                # Siempre clonamos la voz con reference.wav
                # speaker es argumento posicional obligatorio aunque se use reference_audio
                kwargs = {
                    "text": chunk,
                    "language": "Spanish",
                    "temperature": request.temperature,
                    "speaker": request.speaker,
                    "reference_audio": ref_wav,
                }

                # Generamos el audio
                wavs, sr = model.generate_custom_voice(**kwargs)
                audios.append(wavs[0])

        # 4. Unir audio sin cortes
        audio_final = np.concatenate(audios)

        # =========================
        # GUARDAR LOCALMENTE EN DISCO
        # =========================
        timestamp = int(time.time())

        # Carpeta de salida dentro de backend/sources/generated-audios
        output_dir = os.path.normpath(os.path.join(_SCRIPT_DIR, "..", "sources", "generated-audios"))
        os.makedirs(output_dir, exist_ok=True)

        nombre_archivo = os.path.join(output_dir, f"audio_{timestamp}.wav")

        # Guardamos físicamente en la carpeta de salida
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