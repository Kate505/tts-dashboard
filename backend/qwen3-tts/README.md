# TTS Backend API

Backend REST API desarrollado con **FastAPI** para generar audio desde texto usando el modelo **Qwen3-TTS-12Hz-1.7B-CustomVoice**.

## Características

- 🎤 Síntesis de voz natural en español
- 🤖 Modelo Qwen3-TTS 12Hz de 1.7B parámetros
- 🎚️ Control de temperatura para variabilidad
- 👤 Clonación de voz con archivos de referencia
- 📊 API REST documentada con Swagger UI
- ⚡ Procesamiento asíncrono de textos largos
- 🔒 CORS habilitado para el frontend

## Requisitos

- **Python** 3.10+
- **pip** o **conda** para gestionar dependencias
- **4GB+ de RAM** (recomendado 8GB)
- **GPU CUDA** (opcional, mejora mucho el rendimiento)

## Instalación

### 1. Clonar el repositorio

```bash
cd backend
```

### 2. Crear entorno virtual (Recomendado)

#### Con venv

```bash
python -m venv venv
source venv/bin/activate  # En Windows: venv\Scripts\activate
```

#### Con conda

```bash
conda create -n qwen-tts python=3.11
conda activate qwen-tts
```

### 3. Instalar dependencias

```bash
pip install -r requirements.txt
```

Si el archivo `requirements.txt` no existe, instala manualmente:

```bash
pip install fastapi uvicorn torch torchaudio soundfile numpy qwen-tts pydantic python-multipart
```

### 4. Descargar el modelo (Primero que ejecutar la API)

El modelo se descargará automáticamente en la primera ejecución desde Hugging Face. Asegúrate de tener conexión a internet.

```bash
# Opcional: Descargar manualmente
python -c "from qwen_tts import Qwen3TTSModel; Qwen3TTSModel.from_pretrained('Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice')"
```

## Uso

### Iniciar el servidor

```bash
python main.py
```

O con uvicorn directamente:

```bash
uvicorn main:app --reload
```

El servidor estará disponible en:
- **API**: `http://localhost:8000`
- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`

## Endpoints

### POST `/api/generate-audio`

Genera audio desde un texto en español.

**Request:**

```json
{
  "text": "Hola, esto es una prueba de síntesis de voz",
  "speaker": "Vivian",
  "temperature": 0.70,
  "reference_wav_file": "sources/audio-references/reference.wav"
}
```

**Parámetros:**

| Parámetro | Tipo | Defecto | Descripción |
|-----------|------|---------|-------------|
| `text` | string | - | Texto a sintetizar (requerido) |
| `speaker` | string | "Vivian" | Nombre del hablante/voz |
| `temperature` | float | 0.70 | Control de variabilidad (0.0-1.0). Valores bajos = más consistente |
| `reference_wav_file` | string | "sources/audio-references/reference.wav" | Ruta al archivo WAV para clonar voz |

**Response (200 OK):**

```json
{
  "audio_base64": "UklGRiYAAABXQVZFZm10IBAAAAABAAEA..."
}
```

**Errores:**

- `404`: Archivo de referencia no encontrado
- `422`: Validación fallida de parámetros
- `500`: Error en la generación de audio

## Estructura del Proyecto

```
backend/
├── main.py                 # Aplicación FastAPI principal
├── requirements.txt        # Dependencias Python
├── README.md
└── sources/
    ├── audio-references/   # Archivos WAV de referencia para clonación
    │   └── reference.wav
    └── generated-audios/   # Audios generados (salida)
```

## Funcionalidades de Procesamiento

### Mejora de Prosodia

El backend automáticamente:
- Normaliza espacios en blanco
- Añade pausas después de comas, puntos y signos de puntuación
- Convierte saltos de línea en pausas
- Procesa el texto para que suene más natural

### División de Texto

Textos largos se dividen automáticamente en chunks para mejor procesamiento:
- Máximo 120 caracteres por chunk
- Se divide en puntos, signos de exclamación e interrogación
- Los audios se concatenan sin cortes

## Variables de Entorno

Crea un archivo `.env` (opcional):

```env
# Configuración del servidor
HOST=0.0.0.0
PORT=8000
RELOAD=true

# Configuración del modelo
DEVICE=cpu
DTYPE=float32
ATTN_IMPL=eager

# Configuración de audios generados
OUTPUT_DIR=sources/generated-audios
```

## Dependencias Principales

```
fastapi==0.104.1          # Framework web
uvicorn==0.24.0           # Servidor ASGI
torch==2.0.1              # Deep learning
torchaudio==2.0.1         # Procesamiento de audio
soundfile==0.12.1         # Lectura/escritura de WAV
numpy==1.24.3             # Operaciones numéricas
qwen-tts                   # Modelo de síntesis de voz
pydantic==2.0.0           # Validación de datos
```

## Performance

### Recomendaciones

- **CPU**: ~5-10 segundos por texto corto
- **GPU CUDA**: ~1-2 segundos por texto corto
- **Memoria**: ~2GB con precisión float32

### Optimizaciones

Para mejorar performance:

1. **GPU CUDA**: Cambiar `device_map="cpu"` a `device_map="cuda"` en main.py
2. **Precisión**: Cambiar `dtype=torch.float32` a `dtype=torch.float16`
3. **Threading**: Aumentar `torch.set_num_threads()`

```python
# En main.py
device_map = "cuda"  # Para GPU
dtype = torch.float16  # Para menor consumo
torch.set_num_threads(8)  # Más threads
```

## Archivos de Referencia

Para clonar voces, coloca archivos WAV en `sources/audio-references/`:

```bash
sources/audio-references/
├── reference.wav
├── voice_female.wav
└── voice_male.wav
```

Luego usa el parámetro:

```json
{
  "text": "Texto a sintetizar",
  "reference_wav_file": "sources/audio-references/voice_female.wav"
}
```

## CORS

El backend permite CORS desde cualquier origen:

```python
allow_origins=["*"]
```

Para restricción en producción, modifica `main.py`:

```python
allow_origins=["http://localhost:3000", "https://tudominio.com"]
```

## Logs

Para ver logs detallados:

```bash
# Con reload activado
python main.py 2>&1 | tee server.log
```

## Troubleshooting

### Error: "CUDA out of memory"

```bash
# Usar CPU
python main.py  # Ya está configurado para CPU por defecto
```

### Error: "No module named 'qwen_tts'"

```bash
pip install --upgrade qwen-tts
```

### Puerto 8000 en uso

```bash
# Usar otro puerto
uvicorn main:app --port 8001
```

### Modelo no se descarga

```bash
# Verificar conexión a Hugging Face e intentar de nuevo
python -c "from transformers import AutoModel; AutoModel.from_pretrained('Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice')"
```

## Licencia

Mismo que el proyecto principal.
