# FinTrack

FinTrack es una aplicación web para gestionar finanzas personales con autenticación por email y Google, dashboard financiero y seguimiento de ingresos, gastos y ahorro.

## Descripción

La aplicación permite a un usuario:

- iniciar sesión con email y contraseña
- iniciar sesión con Google
- crear y consultar categorías de ingresos y gastos
- registrar transacciones con descripción, monto, fecha y categoría
- visualizar un resumen financiero en tiempo real
- ver gráficos de ingresos, gastos y ahorro
- listar las últimas transacciones y gestionarlas

## Stack tecnológica

### Backend
- Python
- FastAPI
- SQLAlchemy
- SQLite
- JWT
- Google OAuth

### Frontend
- Next.js
- React
- TypeScript
- Tailwind CSS
- Recharts

## Estructura del proyecto

```text
project/
├── backend/
│   ├── app/
│   ├── tests/
│   ├── .env
│   ├── requirements.txt
│   └── fintrack.db
├── frontend/
│   ├── src/
│   ├── public/
│   ├── .env.local
│   ├── package.json
│   └── README.md
├── .gitignore
├── README.md
└── .env.example (opcional)
```

## Requisitos

- Python 3.11+
- Node.js 20+
- npm

## Configuración

### Backend
Crea un archivo `backend/.env` con los valores necesarios:

```env
SECRET_KEY=tu_clave_secreta
GOOGLE_CLIENT_ID=tu_client_id_google
```

### Frontend
Crea un archivo `frontend/.env.local` con:

```env
NEXT_PUBLIC_GOOGLE_CLIENT_ID=tu_client_id_publico_google
```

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

### Frontend

```bash
cd frontend
npm run dev
```

La app quedará disponible en:

- Frontend: http://localhost:3000
- Backend: http://127.0.0.1:8000

## Funcionamiento

1. El usuario entra en la pantalla de login.
2. Puede iniciar sesión con email y contraseña o con Google.
3. El backend valida la identidad y devuelve un token JWT.
4. El frontend guarda la sesión y carga el dashboard.
5. El usuario puede crear, editar o eliminar transacciones.
6. La app calcula ingresos, gastos y ahorro y los muestra en gráficos.

## Notas importantes

- Los archivos `.env` no deben subirse a GitHub.
- La carpeta `.venv`, `node_modules`, `.next` y la base de datos local tampoco.
- El Google Client ID debe configurarse por cada despliegue.

## Estado

Proyecto personal funcional para gestión financiera personal con autenticación y dashboard de control.
