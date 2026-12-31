# Gestión de plantilla: Dimas Escazú

App para un equipo de fútbol femenino de primera división: plantilla, perfiles, pizarra táctica, bienestar y estrés, GPS, microciclo, gimnasio, nutrición, salud, evolución, partidos, entrenamientos, viajes, vacaciones y temporada. Corre en un Worker de Cloudflare con base D1.

## Probar en local

    npm install
    npx wrangler d1 migrations apply dimas-escazu --local
    npm run dev      # http://localhost:8787
    npm test         # con dev corriendo, en otra terminal

Para cargar los datos iniciales, con `dev` corriendo:

    npm run seed
    curl -X POST localhost:8787/api/lote -H 'Content-Type: application/json' -d @scripts/seed.json

## Publicar

    npm run db       # crea las tablas en Cloudflare
    npm run deploy

## Carpetas

- `src/`: API y calendario ICS.
- `public/`: la app. `core.js` tiene la lógica, `tactica.js` la pizarra y `rendimiento.js` bienestar, gimnasio, nutrición y microciclo.
- `apps-script/Code.gs`: puente con Google Sheets. `public/apps-script.txt` es la copia que entrega la app.
- `migrations/`: tablas de D1.
- `scripts/seed.mjs`: datos iniciales. Los marcados `demo: true` son ficticios.

## Privacidad

La app no pide contraseña: cualquiera con el enlace puede ver y editar todo, incluidas las lesiones, el estrés y los comentarios personales. Para restringirla, activá Cloudflare Access. No subas a este repositorio público copias descargadas de la app ni datos reales de jugadoras.
