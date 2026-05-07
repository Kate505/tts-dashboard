# TTS Dashboard Frontend

Frontend moderno desarrollado con **Next.js 16** para interactuar con la API de Text-to-Speech (TTS) basada en Qwen3.

## Características

- 🎨 Interfaz moderna con **shadcn/ui** y **TailwindCSS**
- 🌙 Soporte para modo claro/oscuro
- ⚡ Renderizado rápido con **Next.js Turbopack**
- 📝 Generación de audio desde texto
- 🎚️ Control de temperatura y selección de voces
- 📋 Cola de generación de audios
- 🔧 TypeScript para seguridad de tipos

## Requisitos

- **Node.js** 18+ o **Bun** 1.0+
- npm, yarn, pnpm o **bun** como gestor de paquetes

## Instalación

### Usando Bun (Recomendado)

```bash
# Instalar bun (si aún no lo tienes)
curl -fsSL https://bun.sh/install | bash

# Navegar a la carpeta del frontend
cd frontend

# Instalar dependencias con bun
bun install
```

### Usando npm

```bash
cd frontend
npm install
```

### Usando yarn

```bash
cd frontend
yarn install
```

### Usando pnpm

```bash
cd frontend
pnpm install
```

## Desarrollo

### Con Bun

```bash
bun run dev
```

### Con npm

```bash
npm run dev
```

La aplicación estará disponible en `http://localhost:3000`

## Scripts Disponibles

```bash
# Desarrollo con Turbopack
bun run dev      # o npm run dev

# Compilar para producción
bun run build    # o npm run build

# Ejecutar servidor de producción
bun run start    # o npm start

# Verificar tipos
bun run typecheck     # o npm run typecheck

# Ejecutar linter
bun run lint     # o npm run lint

# Formatear código
bun run format   # o npm run format
```

## Estructura del Proyecto

```
frontend/
├── app/                    # Rutas y layouts de Next.js
│   ├── layout.tsx         # Layout principal
│   ├── page.tsx           # Página principal
│   ├── favicon.ico
│   └── globals.css        # Estilos globales
├── components/            # Componentes React reutilizables
│   ├── ui/                # Componentes UI (shadcn)
│   ├── tts-modal.tsx      # Modal de generación de TTS
│   ├── edit-queue-modal.tsx # Modal para editar cola
│   └── theme-provider.tsx # Proveedor de temas
├── hooks/                 # Hooks personalizados
├── lib/                   # Utilidades y funciones helper
│   ├── queue-utils.ts     # Utilidades de cola
│   └── utils.ts           # Funciones generales
├── types/                 # Tipos TypeScript
│   └── index.ts           # Definiciones de tipos
├── public/                # Archivos estáticos
├── package.json
├── tsconfig.json
├── tailwind.config.js
├── next.config.mjs
└── README.md
```

## Configuración del Backend

Asegúrate de que el backend está corriendo en `http://localhost:8000` antes de usar la aplicación. El frontend está configurado para conectarse a la API en esta dirección.

Para cambiar la URL de la API, modifica las variables de entorno en el código o crea un archivo `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

## Dependencias Principales

- **next** (16.1.7) - Framework React con SSR
- **react** (19.2.4) - Librería de UI
- **tailwindcss** (4.2.1) - Framework CSS utilitario
- **shadcn/ui** - Componentes UI reutilizables
- **next-themes** - Sistema de temas (claro/oscuro)
- **lucide-react** - Iconografía
- **typescript** (5.9.3) - Tipado estático

## Desarrollo Adicional

### Agregar componentes shadcn/ui

```bash
bunx shadcn-ui@latest add badge
```

### Formatear código automáticamente

```bash
bun run format
```

### Verificar errores de tipos

```bash
bun run typecheck
```

## Navegadores Soportados

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+

## Problemas Comunes

### Puerto 3000 en uso

```bash
# Usar otro puerto
bun run dev -- -p 3001
```

### Problemas con bun en M1/M2

Si tienes problemas, puedes usar npm en su lugar:

```bash
npm install
npm run dev
```

## Licencia

Mismo que el proyecto principal.

