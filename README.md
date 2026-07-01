# 🚀 Deep Work OS — Guía de instalación

App PWA de productividad con Matriz Eisenhower, roles, lluvia de ideas, timer y agente IA.

---

## ⏱️ En 10 minutos tienes la app publicada

### PASO 1 — Crea cuenta en GitHub
1. Ve a **https://github.com**
2. Clic en **Sign up**
3. Escribe tu email, crea una contraseña y un nombre de usuario
4. Verifica tu email

---

### PASO 2 — Sube el proyecto a GitHub
1. Inicia sesión en GitHub
2. Clic en el botón verde **New** (o el `+` arriba a la derecha → New repository)
3. Nombre del repositorio: `deepwork-os`
4. Déjalo en **Public**
5. Clic en **Create repository**
6. En la página que aparece, clic en **uploading an existing file**
7. Arrastra **toda la carpeta del proyecto** o sube los archivos uno por uno:
   - `package.json`
   - `public/index.html`
   - `public/manifest.json`
   - `public/sw.js`
   - `src/index.js`
   - `src/App.js`
8. Clic en **Commit changes**

---

### PASO 3 — Crea cuenta en Netlify y conecta GitHub
1. Ve a **https://netlify.com**
2. Clic en **Sign up** → **Sign up with GitHub** (usa la cuenta que acabas de crear)
3. Autoriza Netlify
4. En el dashboard, clic en **Add new site** → **Import an existing project**
5. Clic en **GitHub**
6. Selecciona el repositorio `deepwork-os`
7. En la configuración de build:
   - **Build command:** `npm run build`
   - **Publish directory:** `build`
8. Clic en **Deploy site**

---

### PASO 4 — Espera 2 minutos
Netlify construye y publica la app. Verás una URL como:
```
https://deepwork-os-abc123.netlify.app
```

---

### PASO 5 — Instalar en Android
1. Abre esa URL en **Chrome para Android**
2. Aparecerá un banner o botón **"Instalar App"** / **"Añadir a pantalla de inicio"**
3. Toca instalar → la app aparece como ícono en tu teléfono

### Instalar en PC (Windows/Mac)
1. Abre la URL en **Chrome**
2. En la barra de direcciones, verás un ícono de instalación (📲) a la derecha
3. Clic en él → **Instalar**
4. La app se abre como ventana independiente, sin barra del navegador

---

### PASO 6 — Compartir
Simplemente comparte la URL:
```
https://tu-app.netlify.app
```
Cualquier persona puede abrirla en su navegador e instalarla en su dispositivo.

---

## 🔧 Dominio personalizado (opcional)
En Netlify → Site settings → Domain management → Add custom domain
Puedes usar un dominio propio como `deepwork.tuempresa.com`

---

## 📦 Estructura del proyecto
```
deepwork-pwa/
├── public/
│   ├── index.html      ← Página principal con config PWA
│   ├── manifest.json   ← Metadata de la app (nombre, ícono, color)
│   └── sw.js           ← Service Worker (funciona offline)
└── src/
    ├── index.js        ← Punto de entrada React
    └── App.js          ← Toda la lógica de la app
```

---

## 🆕 Actualizar la app
1. Edita los archivos en GitHub directamente (clic en el archivo → ícono lápiz)
2. Guarda los cambios (Commit)
3. Netlify detecta el cambio y redespliega automáticamente en ~2 min
4. Todos los usuarios ven la versión nueva la próxima vez que abran la app
