# TTS Dashboard - Qwen3 Full Stack

Aplicación full-stack completa de **Text-to-Speech (TTS)** usando el modelo **Qwen3-TTS** de Alibaba. Sintetiza voz natural en español con capacidad de clonación de voces.

## 🚀 Características

- ✨ **Síntesis de voz natural** en español con Qwen3-TTS
- 🎨 **Interfaz moderna** con Next.js y shadcn/ui
- 🌙 **Modo claro/oscuro** automático
- 🎚️ **Control de parámetros** (temperatura, selección de voz)
- 👤 **Clonación de voz** usando archivos de referencia
- 📋 **Cola de generación** de audios
- ⚡ **API REST** rápida y documentada
- 🔄 **Renderizado asíncrono** de textos largos

## 📋 Requisitos

### Global

- **Git** para clonar el repositorio
- Conexión a internet (para descargar el modelo Qwen3-TTS)

### Backend

- **Python 3.10+**
- **pip** o **conda**
- **4GB+ RAM** (recomendado 8GB)
- GPU CUDA opcional (mejora rendimiento)

### Frontend

- **Node.js 18+** o **Bun 1.0+**
- npm, yarn, pnpm o **bun**

## 📦 Instalación Rápida

### 1. Clonar el repositorio

```bash
git clone <tu-repo-url>
cd "qwen-3 full-stack"
```

### 2. Configurar Backend

```bash
cd backend

# Crear entorno virtual
python -m venv venv
source venv/bin/activate  # En Windows: venv\Scripts\activate

# Instalar dependencias
pip install fastapi uvicorn torch torchaudio soundfile numpy qwen-tts

# Descargar el modelo (opcional, se descarga automáticamente al iniciar)
python -c "from qwen_tts import Qwen3TTSModel; Qwen3TTSModel.from_pretrained('Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice')"
```

### 3. Configurar Frontend

```bash
cd frontend

# Con Bun (Recomendado)
bun install

# O con npm
npm install
```

## 🎯 Ejecución

### Iniciar Backend

```bash
cd backend

# Activar entorno virtual
source venv/bin/activate  # En Windows: venv\Scripts\activate

# Iniciar servidor
python main.py
```

El backend estará disponible en:
- API: `http://localhost:8000`
- Documentación: `http://localhost:8000/docs`

### Iniciar Frontend

En otra terminal:

```bash
cd frontend

# Con Bun
bun run dev

# O con npm
npm run dev
```

El frontend estará disponible en: `http://localhost:3000`

## 📁 Estructura del Proyecto

```
qwen-3 full-stack/
├── backend/
│   ├── main.py                 # API FastAPI principal
│   ├── sources/
│   │   ├── audio-references/   # Archivos WAV para clonación
│   │   └── generated-audios/   # Audios generados
│   └── README.md              # Documentación backend
│
├── frontend/
│   ├── app/                   # Rutas y layouts
│   ├── components/            # Componentes React
│   ├── hooks/                 # Hooks personalizados
│   ├── lib/                   # Utilidades
│   ├── types/                 # Tipos TypeScript
│   ├── package.json
│   └── README.md             # Documentación frontend
│
└── README.md                 # Este archivo
```

## 🔧 Configuración

### Cambiar Puerto del Backend

En `backend/main.py`, modifica:

```python
# Por defecto es 8000
uvicorn.run(app, host="0.0.0.0", port=8001)
```

### Cambiar URL de la API en Frontend

En el código del frontend, busca las llamadas a `localhost:8000` y cámbilas, o crea un archivo `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

### Usar GPU CUDA

En `backend/main.py`, cambia:

```python
# De:
device_map="cpu",

# A:
device_map="cuda",
```

## 📚 Documentación Detallada

- [Backend README](backend/qwen3-tts/README.md) - Guía completa del API
- [Frontend README](./frontend/README.md) - Guía completa de la interfaz

## 🎤 Uso de la API

### Generar audio

```bash
curl -X POST "http://localhost:8000/api/generate-audio" \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Hola, esto es una prueba",
    "speaker": "Vivian",
    "temperature": 0.70
  }'
```

### Clonar voz

```bash
curl -X POST "http://localhost:8000/api/generate-audio" \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Texto con voz clonada",
    "reference_wav_file": "sources/audio-references/reference.wav"
  }'
```

## ⚙️ Stack Tecnológico

### Backend

- **FastAPI** - Framework web moderno
- **Uvicorn** - Servidor ASGI
- **Torch** - Deep Learning
- **Qwen3-TTS** - Modelo de síntesis de voz
- **SoundFile** - Procesamiento de audio

### Frontend

- **Next.js 16** - Framework React con SSR
- **React 19** - Librería de UI
- **TypeScript** - Tipado estático
- **TailwindCSS** - Framework CSS
- **shadcn/ui** - Componentes reutilizables
- **Lucide React** - Iconografía

## 🐛 Troubleshooting

### Backend no inicia

```bash
# Verificar Python
python --version  # Debe ser 3.10+

# Reinstalar dependencias
pip install --upgrade -r requirements.txt
```

### Frontend no compile

```bash
# Limpiar cache y reinstalar
rm -rf node_modules bun.lock
bun install  # o npm install
```

### Modelo no se descarga

```bash
# Verificar conexión a internet y reintentar
python main.py
```

### Puerto en uso

```bash
# Backend: ubica qué proceso usa el puerto
lsof -i :8000

# Frontend: usar otro puerto
npm run dev -- -p 3001
```

## 📝 Notas Importantes

1. **Primera ejecución**: El modelo (~2GB) se descargará automáticamente
2. **Performance**: CPU tarda 5-10s, GPU tarda 1-2s por audio
3. **CORS**: Backend permite todos los orígenes (seguridad configurable en producción)
4. **Archivos de audio generados**: Se guardan en `backend/sources/generated-audios/`

## 🔐 Seguridad en Producción

Antes de deployar:

1. Restringir CORS en backend a dominios específicos
2. Añadir autenticación si es necesario
3. Validar el tamaño máximo de texto
4. Implementar rate limiting
5. Usar variables de entorno para configuración sensible

## 📄 Licencia

MIT (o la que corresponda)

## 🤝 Contribuciones

Las contribuciones son bienvenidas. Por favor:

1. Fork el repositorio
2. Crea una rama para tu feature (`git checkout -b feature/amazing-feature`)
3. Commit tus cambios (`git commit -m 'Add amazing feature'`)
4. Push a la rama (`git push origin feature/amazing-feature`)
5. Abre un Pull Request

## 📧 Contacto

Para preguntas o soporte, contacta a través del repositorio.
