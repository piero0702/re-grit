# Grit: mapa de funcionalidades

> Investigación: 2026-11-19 · Fuente principal: ficha del App Store (US, JP, KR) + notas de versión 5.0.3 → 6.2.0
> App analizada: **Grit: Daily Habit Tracker / Grit: Habits, Routines, Goals**, de **GrittyApps** (id6446997766) · web: https://gritapp.net

---

## 0. Ficha rápida

| Campo        | Valor                                                                               |
| ------------ | ----------------------------------------------------------------------------------- |
| Categoría    | Productividad                                                                       |
| Subtítulo    | "Goal & Routine Planner, ADHD" / "Timer, Study, Gym & Self Care"                    |
| Modelo       | Freemium: gratis hasta 3 hábitos; **Grit Premium** desbloquea todo                  |
| Precios (US) | Mensual $1.99–$9.99 · Anual $12.99–$29.99 (con free trial) · Lifetime $19.99–$44.99 |
| Rating       | 4.8 ★ (16K ratings en US)                                                           |
| Plataformas  | iPhone, iPad, Mac (M1+), Apple Watch, Apple Vision Pro (requiere OS 26+)            |
| Idiomas      | 33 (incluye español)                                                                |
| Tamaño       | ~287 MB                                                                             |

**Propuesta de valor:** tracker de hábitos para crear buenos hábitos y dejar los malos, con foco en rutinas, metas, timers, integración con el ecosistema Apple y público con TDAH.

---

## 1. CORE: Hábitos

### 1.1 Creación y tipos de hábito
- Crear hábitos para **construir** (buenos) o **romper** (malos)
- **Hábitos con unidad / meta cuantitativa** (ej. calorías, distancia, repeticiones)
- Unidad **Sí/No** (hábito binario)
- **Hábitos de Checklist** (subtareas dentro del hábito)
- **Hábitos basados en tiempo** (con timer integrado)
- **Hábitos de Screen Time**: medir tiempo en apps, categorías o sitios web elegidos
- **Hábitos de workout**: tracking de calorías y distancia
- Hábitos sincronizados desde **Apple Health** (automáticos)
- Biblioteca de **íconos** y **colores** personalizables por hábito

### 1.2 Programación (scheduling)
- Frecuencia diaria, semanal y mensual
- **Días específicos de la semana** para hábitos semanales
- **Días específicos del mes** para hábitos mensuales
- Modalidad **"X días por semana"** / **"X días por mes"**
- Repetir **cada N días / semanas / meses**
- **"Contar desde la última vez que lo completaste"** (para hábitos cada pocos días)
- **Repeat Plan**: cambiar el calendario de un hábito **sin perder el progreso anterior**
- Opción **"Mantener en la lista toda la semana o el mes"**

### 1.3 Registro de progreso
- Marcar hábito como **completado**
- Marcar hábito como **fallido**
- **Saltar** días / periodos
- **Modo vacaciones** (periodos que no cuentan en promedios ni rompen rachas)
- **Arrastrar sobre los hábitos** para cambiar el progreso rápido (gesto)
- Excluir hábitos específicos del **progreso diario**

### 1.4 Organización
- **Grupos de hábitos** (agrupar hábitos relacionados, ej. "Mañana", "Gym")
- **Búsqueda** de hábitos desde la pantalla principal
- **Filtros rápidos** desde la pantalla principal
- Vista de progreso tipo **círculos** (Circles Progress View)
- **Gráficos de progreso en la lista** de hábitos (barras, cuadrícula, línea)
- Layouts **multicolumna** en pantallas anchas (iPad/Mac)

---

## 2. CORE: Rachas y motivación

- **Streaks (rachas)** por hábito
- Un día libre **no rompe la racha** en hábitos de "X días por semana/mes"
- Opción para **desactivar las rachas**
- **Logros (Achievements)**: hitos que se desbloquean al construir rachas
- **Weekly Recap**: resumen semanal del desempeño

---

## 3. CORE: Timer integrado

- **Timer start/stop** para hábitos de tiempo
- Configurar el timer como **acción por defecto** del hábito
- **Alertas de intervalo** durante el timer
- **Auto-stop** al alcanzar la meta
- Alertas de timer
- **Mantener la pantalla encendida** mientras corre el timer

---

## 4. CORE: Recordatorios y notificaciones

- **Smart Reminders** (recordatorios inteligentes)
- **Recordatorios personalizados por hábito**
- **Recordatorios personalizados por grupo**
- **Alarmas a pantalla completa** para recordatorios personalizados
- Desactivar notificaciones de un grupo desactiva las de todos sus hábitos
- Integración con la app **Recordatorios de Apple** (cada periodo de hábito aparece en una lista "Grit")

---

## 5. Bloqueo de apps (anti-distracción)

- **Bloquear apps seleccionadas hasta completar un hábito**
- **Bloqueo por grupo**: bloquear apps hasta completar todos los hábitos del grupo o alcanzar un objetivo de desbloqueo
- **Hora de inicio** del bloqueo configurable
- **Unlock target** (meta mínima para desbloquear)
- Se configura desde iPhone o iPad (usa Screen Time API)

---

## 6. Estadísticas e insights

- **Estadísticas útiles** por hábito y globales (completas solo en Premium)
- Pantalla de estadísticas **rediseñada** con secciones **reordenables** (drag & drop)
- **Gráficos interactivos** con selección de puntos
- Promedios que **ignoran periodos saltados o de vacaciones**
- **Vista mensual** (Monthly Overview)
- Detalle de hábito con historial

---

## 7. Widgets (iOS / watchOS)

- Widgets de progreso general
- **Widget detallado de hábito**
- **Widget semanal interactivo** (marcar desde el widget)
- **Widget de racha**
- Widgets de **barras** y **líneas**
- Widget **Monthly Overview**
- Opción para **ocultar ejes** en widgets de gráficos
- **Ordenar** widgets
- Widgets de **Control Center** (incl. Apple Watch)
- **Widgets configurables en Apple Watch**

---

## 8. Integraciones del ecosistema Apple

- **Apple Health**: sincronización automática (pasos, ejercicio, Stand/Roll Hours, State of Mind, etc.)
- **iCloud**: sincronización entre dispositivos
- **Siri Shortcuts**: comandos de voz y atajos (registrar progreso, agregar hábito)
- **Screen Time API**: hábitos de tiempo en pantalla y bloqueo de apps
- **Apple Reminders**: espejo de hábitos en Recordatorios
- **Apple Watch app**: detalle de hábitos rediseñado, círculos de progreso, control de timers
- Mac, iPad y **Vision Pro** nativos

---

## 9. Social

- **Compartir hábitos con amigos**: invitar a otros a seguir y apoyar tu progreso (accountability)

---

## 10. Personalización y UX

- **Modo oscuro**
- **Personalización de colores**
- Diseño **Liquid Glass** (iOS 26)
- Más íconos para hábitos
- Accesibilidad: VoiceOver, texto grande (200%+), interfaz oscura, movimiento reducido
- 33 idiomas

---

## 11. Monetización (Free vs Premium)

| | Free | Premium |
|---|---|---|
| Nº de hábitos | Hasta 3 | Ilimitados |
| Estadísticas | Básicas | Completas |
| Resto de features | Limitado | "Acceso a todas las funciones" |
| Planes | — | Mensual, anual (con prueba gratis) y lifetime; Family Sharing |

---

## 12. Resumen: módulos core (para referencia de producto)

1. **Motor de hábitos**: tipos (binario, cantidad, tiempo, checklist, screen time, Health) + scheduling flexible
2. **Registro de progreso**: completar / fallar / saltar / vacaciones, gestos rápidos
3. **Rachas + logros + recap semanal**: capa de motivación
4. **Timer**: hábitos basados en tiempo
5. **Recordatorios**: por hábito, por grupo, alarmas
6. **Bloqueo de apps**: forzar el cumplimiento
7. **Estadísticas**: gráficos, promedios, vistas mensuales
8. **Widgets**: interacción sin abrir la app
9. **Sync + integraciones**: iCloud, Health, Siri, Reminders, Watch
10. **Social**: compartir hábitos con amigos
11. **Freemium**: límite de 3 hábitos

---

## Nota: otras apps llamadas "Grit"

Hay varias apps con el mismo nombre; este documento cubre la de **GrittyApps**, que es la más popular. Las otras:
- **Grit (Android, open source)**: to-do list con recordatorios + habit tracker, analíticas con "habit maps", widgets.
- **Grit: Routine with your friends** (Kwanwoo Kim): retos diarios, leaderboard y recompensas con amigos.
- **Grit Method: Show Up Daily** (Contrast LLC): tracker basado en valores/carácter, 4 metas diarias, rachas, stats (suscripción).
- **Grit: Improve Daily With AI** (Sparktonic): frases motivacionales, chat con IA y seguimiento de metas.

## Fuentes
- https://apps.apple.com/us/app/grit-daily-habit-tracker/id6446997766
- https://apps.apple.com/jp/app/id6446997766
- https://apps.apple.com/kr/app/id6446997766
- https://alternativeto.net/software/grit-habit-tracker/about/
- https://apps.apple.com/py/app/grit-routine-with-your-friends/id1665795193
- https://apps.apple.com/app/id6772582252
- https://9to5mac.com/?p=1054747
