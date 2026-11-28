<div align="center">
  <img src="GHOST_Logo_v4.webp" alt="G.H.O.S.T. Tactical Operations Logo" width="300" />

# G.H.O.S.T. Tactical Operations

**Base de Operaciones Web & Hub de Inteligencia**

</div>

---

## 📁 Estructura del Proyecto

```text
project_ghost/
├── api/                   # Backend Serverless (Vercel Functions)
│   ├── auth/              # Rutas de autenticación Discord OAuth2
│   │   ├── login.js       # Redirección a Discord
│   │   ├── callback.js    # Intercambio de token y cookies seguras
│   │   ├── me.js          # Verificador de sesión activa
│   │   └── logout.js      # Destrucción de sesión
│   ├── lib/               # Librerías compartidas (Supabase y sesiones)
│   ├── schema-sessions.sql # Migración de sesiones revocables
│   ├── save-data.js       # Hook de guardado genérico
│   ├── get-all.js         # Endpoint de lectura restringido
│   └── discord-webhook.js # Endpoint protegido para bots
├── assets/                # Recursos estáticos Frontend
│   ├── css/               # Estilos tácticos (Vanilla CSS)
│   ├── js/                # Lógica de interfaz (Vanilla JS)
│   └── operations/        # Informes de misiones (HTML)
├── .env.example           # Plantilla de variables de entorno
├── vercel.json            # Configuración de despliegue y CORS
└── *.html                 # Páginas principales del HUD
```

---

## ⚙️ Funcionamiento de la Infraestructura

G.H.O.S.T. no es solo un sitio web estático. Funciona como una **Terminal de Inteligencia Interactiva** conectada a un backend seguro y a la plataforma Discord.

### 1. Interfaz HUD (Frontend)

El sitio está desarrollado en Vanilla HTML, CSS y JS, diseñado para simular una terminal táctica militar inmersiva. Carece de frameworks pesados para garantizar tiempos de carga instantáneos (Zero-JS overhead donde no es necesario).

### 2. Autenticación Integrada (Discord OAuth2)

Mediante rutas _Serverless_ (`/api/auth/*`), los operativos pueden identificarse usando su cuenta de Discord.

- **Incentivo de Lore:** Al iniciar sesión, la web desencripta dinámicamente "Inteligencia Clasificada" (ej. Directiva Omega en Protocolos) ocultando las barreras visuales de censura.
- **Seguridad:** Utiliza estado CSRF, cookies HttpOnly/Secure y sesiones firmadas HMAC-SHA256 con revocación por sesión. El token de Discord es revocado inmediatamente tras leer el perfil.
- **Configuración de sesiones:** Ejecuta `api/schema-sessions.sql` en Supabase después de `api/schema-users.sql` antes de desplegar cambios de autenticación; sin esa tabla, no se pueden crear ni validar sesiones.

### 3. Base de Datos Oculta (Supabase)

Todo el almacenamiento de usuarios y telemetría se realiza en una base de datos PostgreSQL en Supabase.

- Totalmente invisible para el cliente gracias a **Row Level Security (RLS)** sin políticas públicas.
- Solo las funciones `/api/*` pueden operar sobre la base de datos usando una clave `service_role` protegida en las variables de entorno de Vercel.

### 4. Sincronización con Bots (Webhooks preparados)

La arquitectura incluye la ruta `/api/discord-webhook.js` protegida por un `API_SECRET`. Esto permite que futuros bots de Discord de la comunidad inyecten datos a la web o reciban telemetría en tiempo real desde la web hacia los canales del servidor militar.

---

## 🔒 Aviso Legal y Derechos

**© 2026 G.H.O.S.T. TACTICAL OPERATIONS | TODOS LOS DERECHOS RESERVADOS.**

> [!WARNING] **Advertenica Ficticia:** G.H.O.S.T. (Grupo de Hostigamiento y Operaciones de Sabotaje Táctico) es una comunidad de roleplay táctico y simulación militar en videojuegos. Ninguna operación, protocolo o actividad descrita en este repositorio o sitio web es real. No estamos afiliados a organizaciones militares o gubernamentales reales.

Cualquier copia, distribución, o uso no autorizado de los identificadores visuales, logotipos, código fuente o lore narrativo sin el permiso expreso de la administración de la comunidad está estrictamente prohibido.
