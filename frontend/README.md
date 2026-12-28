# FinTrack

FinTrack es una aplicación web para gestionar finanzas personales con autenticación por email y Google, panel de control financiero y registro de transacciones por categorías.

## Descripción

La aplicación permite a un usuario:

- iniciar sesión con correo y contraseña
- iniciar sesión con Google
- crear y consultar categorías de ingresos y gastos
- registrar transacciones con descripción, monto, fecha y categoría
- visualizar un dashboard con resumen financiero
- consultar ingresos, gastos y ahorro mensual
- ver gastos por categoría en gráficos

## Tecnologías utilizadas

### Backend
- Python
- FastAPI
- SQLAlchemy
- SQLite (modo desarrollo)
- JWT para autenticación
- Google OAuth con Google Identity / Google Auth

### Frontend
- Next.js
- React
- TypeScript
- Tailwind CSS
- Recharts para gráficos

## Funcionalidades principales

### Autenticación
- Login con email y contraseña
- Login con Google
- Guardado de sesión con token JWT
- Usuarios de Google creados automáticamente con categorías por defecto

### Dashboard financiero
- Resumen de ingresos y gastos
- Cálculo de ahorro
- Gráficos mensuales de ingresos y gastos
- Gastos por categoría
- Listado de últimas transacciones

### Gestión de transacciones
- Crear nueva transacción
- Editar transacción existente
- Eliminar transacción
- Asociación con categoría
- Cálculo del signo según el tipo de categoría (ingreso/gasto)

## Estructura del proyecto

```text
project/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── db/
│   │   ├── models/
│   │   ├── schemas/
│   │   └── main.py
│   ├── tests/
│   ├── .env
│   ├── requirements.txt
│   └── fintrack.db
├── frontend/
│   ├── src/
│   ├── public/
│   ├── .env.local
│   ├── package.json
│   ├── next.config.ts
│   └── README.md
└── README.md
```

## Requisitos

- Python 3.11 o superior
- Node.js 20 o superior
- npm

## Configuración

### Backend
Crea un archivo `.env` dentro de la carpeta `backend` con los siguientes valores:

```env
SECRET_KEY=tu_clave_secreta
GOOGLE_CLIENT_ID=tu_client_id_de_google
```

### Frontend
Crea un archivo `.env.local` dentro de la carpeta `frontend` con:

```env
NEXT_PUBLIC_GOOGLE_CLIENT_ID=tu_client_id_publico_de_google
```

> El Client ID de Google debe estar configurado en la consola de Google Cloud y habilitado para OAuth.

## Instalación

### 1. Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Frontend

```bash
cd frontend
npm install
```

## Ejecución

### Backend

```bash
cd backend
.venv\Scripts\activate
python -m uvicorn app.main:app --reload
```

La API quedará disponible en:

- http://127.0.0.1:8000

### Frontend

```bash
cd frontend
npm run dev
```

La aplicación quedará disponible en:

- http://localhost:3000

## Cómo funciona la aplicación

1. El usuario accede a la pantalla de login.
2. Puede elegir entre:
   - email + contraseña
   - continuar con Google
3. El backend valida las credenciales y genera un JWT.
4. La sesión se guarda en el frontend y se usa para consultar la API.
5. El dashboard carga las categorías y transacciones asociadas al usuario autenticado.
6. Cuando el usuario crea una transacción, el backend calcula el monto según el tipo de categoría y la guarda en la base de datos.
7. El frontend actualiza el dashboard con los nuevos datos.

## Seguridad

- Las contraseñas se almacenan hashadas
- Los tokens JWT se usan para identificar el usuario autenticado
- La API valida el usuario en cada petición protegida
- La autenticación con Google se valida con el cliente ID de Google

## Estado del proyecto

Este proyecto está pensado como una base funcional para un dashboard financiero personal, con posibilidad de ampliación para:

- exportación de datos
- filtros por fechas
- más gráficos y análisis
- categorías personalizadas por el usuario
- autenticación avanzada y roles

## Autor

Proyecto personal desarrollado para gestionar finanzas personales con una estructura frontend/backend clara y escalable.
