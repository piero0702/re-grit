# Hábitos: tracker personal (PWA inspirada en Grit)

PWA para iPhone hecha con Next.js, Supabase y Vercel. Costo: $0.
Mapa de funcionalidades de referencia: [`GRIT_FUNCIONALIDADES.md`](GRIT_FUNCIONALIDADES.md).

## Funcionalidades

- **Hábitos:** Sí/No, Cantidad (con meta y unidad), Tiempo (cronómetro), Checklist. También hábitos para **dejar un vicio** (cuentan como logrados salvo que marques una recaída).
- **Frecuencias:** diario, días de la semana, X veces por semana o por mes, días del mes, cada N días/semanas/meses (con opción "contar desde la última vez").
- **Registro:** completar, fallido, saltar, limpiar, notas por día y edición de días pasados (con la tira semanal o tocando el calendario).
- **Rachas:** se mantienen con saltos y vacaciones, y un día libre no rompe las rachas semanales o mensuales. Incluye **logros** (3, 7, 14… 365).
- **Timer:** se guarda en el servidor (sobrevive al cierre de la app), se detiene solo al llegar a la meta, mantiene la pantalla encendida y avisa por push al terminar.
- **Recordatorios push:** varios por hábito, se silencian por grupo y no se envían si ya completaste el hábito.
- **Grupos**, **búsqueda**, **filtros** (pendientes/hechos/grupo), **orden** de hábitos y **archivado**.
- **Estadísticas:** resumen semanal, progreso de los últimos 14 días, cumplimiento a 30 días, totales y promedios, mapa de calor y gráfico semanal.
- **Modo vacaciones**, zona horaria y modo oscuro automático.

## Puesta en marcha (una sola vez)

### 1. Supabase (base de datos y login, gratis)
1. Crea un proyecto en https://supabase.com.
2. **SQL Editor** → pega el contenido de `supabase/migrations/0001_init.sql` → **Run**, y luego `0003_grants.sql` → **Run**.
   La `Project URL` es `https://<ref>.supabase.co`, no la URL del dashboard.
3. **Authentication → Sign In / Providers → Email**: desactiva *Confirm email* (es para uso personal y así entras directo).
4. **Project Settings → API Keys**: copia la `Project URL`, la **publishable key** (`sb_publishable_...`) y la **secret key** (`sb_secret_...`).

### 2. Variables de entorno
`.env.local` ya tiene las claves VAPID y `CRON_SECRET` generadas. Completa solo las 3 de Supabase:
```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
SUPABASE_SECRET_KEY=sb_secret_...
```

### 3. Probar en local
```bash
npm run dev        # http://localhost:3000
npm test           # tests de la lógica (rachas, frecuencias, stats)
```

### 4. GitHub + Vercel
1. Crea un repo **privado** en GitHub y súbelo (`git remote add origin ... && git push -u origin main`).
2. En https://vercel.com → **Add New Project** → importa el repo.
3. En **Environment Variables** pega **todas** las variables de `.env.local` y despliega.

### 5. Recordatorios (cron cada minuto, gratis con Supabase)
1. Abre `supabase/migrations/0002_cron.sql` y reemplaza `<YOUR_APP_URL>` (tu URL de Vercel) y `<YOUR_CRON_SECRET>` (el de `.env.local`).
2. Pégalo en el SQL Editor de Supabase → **Run**.

### 6. Instalar en el iPhone
1. Abre tu URL de Vercel en **Safari** → **Compartir** → **Agregar a pantalla de inicio**.
2. Abre la app desde el ícono, crea tu cuenta y ve a **Ajustes → Activar notificaciones → Probar**.

> En iOS las notificaciones push solo funcionan desde la app instalada (iOS 16.4 o superior).

## Estructura
```
src/lib/domain/     lógica pura + tests (fechas, frecuencias, rachas, estadísticas)
src/lib/data.ts     consultas y mutaciones (React Query + Supabase, optimistas)
src/lib/actions.ts  acciones de hábitos, timer y wake lock
src/components/     pantallas (Hoy, Detalle, Formulario, Stats, Grupos, Ajustes)
src/app/api/        push de prueba y cron de recordatorios
public/sw.js        service worker (push)
supabase/migrations esquema con RLS y cron
```
