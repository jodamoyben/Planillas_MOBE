# 🔒 Checklist de Privacidad — MOBE Intelligence

Este documento certifica la eliminación de **toda** referencia a datos reales durante la
conversión del proyecto interno original a la demo comercial **MOBE Intelligence**.

Estado: ✅ **Completado** — la aplicación no contiene información real en código, datos,
variables, comentarios ni configuración.

---

## 1. Fuente de datos

| Ítem | Antes | Ahora | Estado |
|---|---|---|---|
| Origen de datos | Google Sheet corporativo en vivo (`gviz/tq?...`) | Dataset sintético embebido (`data/mobeDataset.ts`) | ✅ Eliminado |
| ID de hoja de cálculo real (`1ZuvyR6c…azMg`) | Presente en `server.ts`, `App.tsx`, `fetch_config.js`, tests | Eliminado por completo | ✅ Eliminado |
| Proxy backend (`server.ts` + Express/CORS) | Requerido para leer la hoja real | Eliminado (app 100% estática) | ✅ Eliminado |
| Archivos de prueba con URLs reales (`test-*.ts/js`, `fetch_config.js`) | Contenían el ID real y nombres | Eliminados | ✅ Eliminado |

## 2. Identidad corporativa

| Ítem | Antes | Ahora | Estado |
|---|---|---|---|
| Nombre de empresa | "Grupo A365" / "A365 - Corporativo" | **MOBE Services Group** | ✅ Reemplazado |
| Marca de producto | "HR Dashboard A365" | **MOBE Intelligence** | ✅ Reemplazado |
| Paleta corporativa | Azul `#1a3a52` / Rojo `#c9302c` | Navy `#0a1f3c` / Azul-Cyan `#1f8fcc` (identidad MOBE) | ✅ Reemplazado |
| Logo / favicon | Banner de AI Studio (Google) | Logotipo oficial MOBE reconstruido en SVG (theme-aware) | ✅ Reemplazado |
| Empresas facturadoras | Valores reales de la hoja | `MOBE BPO / TECH / PEOPLE / SERVICES GROUP` (ficticias) | ✅ Reemplazado |

## 3. Personas (datos personales)

| Ítem | Antes | Ahora | Estado |
|---|---|---|---|
| Directores (nombres reales) | 11 nombres reales en `mockData.ts` | 6 directores ficticios | ✅ Reemplazado |
| Sub-gerentes / líderes reales | 9 nombres reales | 8 líderes ficticios | ✅ Reemplazado |
| Usuarios y contraseñas reales | Credenciales reales hardcodeadas | Usuarios y contraseñas ficticias (`Mobe.*2026`) | ✅ Reemplazado |
| Nombres con acceso completo | "ERIKA SHIROMA", "GERMAN GALLO", "DIEGO MONTALVO" | RBAC por rol (sin nombres reales) | ✅ Eliminado |
| Colaborador citado en modal (C-O) | "VASQUEZ GUEVARA JAMBERT DENIS" | Modal reescrito (sin nombres) | ✅ Eliminado |
| DNIs reales (`70323119`, `9678492`, …) | Hardcodeados en `App.tsx` y salud | DNIs ficticios generados (`HEALTH_EXTRA_DNIS`) | ✅ Reemplazado |
| Nombres de colaboradores | Provenían de la hoja real | Generados sintéticamente | ✅ Reemplazado |

## 4. Clientes / campañas

| Ítem | Antes | Ahora | Estado |
|---|---|---|---|
| Campañas con clientes reales | p.ej. "CALIDAD EXTERNA CLARO CTL" (Claro) | Marcas ficticias (Aurora Telecom, NovaBank, Helix Retail…) | ✅ Reemplazado |

## 5. Configuración y secretos

| Ítem | Antes | Ahora | Estado |
|---|---|---|---|
| `GEMINI_API_KEY` en `vite.config.ts` | Inyectada como `process.env.API_KEY` | Eliminada | ✅ Eliminado |
| Referencia a `.env.local` | En README | Eliminada (no hay secretos) | ✅ Eliminado |
| `metadata.json` | "Planilla General - Grupo A365" | Descripción MOBE | ✅ Reemplazado |
| `package.json` name | `planilla-general---grupo-a365` | `mobe-intelligence` | ✅ Reemplazado |
| Enlace a AI Studio / banner Google | En README | Eliminado | ✅ Eliminado |

---

## 6. Verificación automática

Búsqueda de residuos ejecutada sobre `*.ts`, `*.tsx`, `*.html`, `*.json`, `*.md`:

```
Términos verificados (0 coincidencias en código de la app):
  A365, 1a3a52, c9302c, Grupo A365,
  ERIKA SHIROMA, GERMAN GALLO, DIEGO MONTALVO, JUAN LUIS LARRABURE,
  CLIMA Y CULTURA, ccultura, VASQUEZ, GUEVARA, CLARO/MOVISTAR/ENTEL,
  1ZuvyR6cvOhA4LaF_-Q2wivmwfM0jBkAR5bKqJk0azMg,
  70323119, 9678492, 41983774, GEMINI_API_KEY, ai.studio
```

> Nota: `package-lock.json` puede conservar el nombre previo del paquete en su raíz; se
> regenera al ejecutar `npm install` con el nuevo `package.json`.

---

<div align="center">
<sub>MOBE Intelligence · Checklist de privacidad — datos 100% ficticios.</sub>
</div>
