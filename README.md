<div align="center">

# 🟢 MOBE Intelligence

### People &amp; Payroll Analytics para **MOBE Services Group**

*La plataforma de Business Intelligence que convierte la planilla en decisiones.*

`React 19` · `TypeScript` · `Vite` · `Recharts` · `Tailwind CSS`

</div>

---

## 📌 ¿Qué es MOBE Intelligence?

**MOBE Intelligence** es una suite SaaS de analítica de personas y costos laborales diseñada
para operaciones intensivas en talento (BPO, contact center y servicios corporativos).
Centraliza la planilla, la demografía, la rotación, la estructura salarial, las liquidaciones
y la facturación por cliente en un único cockpit ejecutivo, y las potencia con un
**motor de recomendaciones (MOBE AI)** que traduce los datos en acciones.

> ⚠️ **Demo comercial.** Esta instancia utiliza un dataset **100% ficticio y sintético**
> de la empresa demostrativa *MOBE Services Group*. No contiene ni referencia información
> real de ninguna persona, cliente o compañía. Ver [`PRIVACY-CHECKLIST.md`](./PRIVACY-CHECKLIST.md).

---

## ✨ Módulos incluidos

| Módulo | Descripción |
|---|---|
| **Demografía** | Headcount, generaciones, género, nacionalidad, antigüedad y distribución geográfica. |
| **Costos** | Costo total empleador, evolutivo mensual y jerarquía Dirección → Grupo → Campaña → Cargo. |
| **MOBE AI · Insights** | Recomendaciones automáticas con severidad, nivel de confianza y acción sugerida. |
| **Insights de Planilla** | Comparativos período a período y detalle analítico. |
| **Var. de Planilla &amp; Driver de Facturación** | Cruce de costo de planilla contra ingresos facturados por campaña. |
| **Detalle de Planilla** | Vista granular por colaborador con exportación a Excel. |
| **Estructura Salarial** | Composición de la remuneración (básico, bonos, comisiones, descuentos). |
| **Absentismo y Rotación** | Inasistencias y bajas por dirección, grupo, campaña y cargo. |
| **Directores** | Panel de costos por línea de dirección. |
| **Liquidaciones** | Provisión y estado de pagos de cese. |
| **Colaboradores Salud** | Programa de bienestar y aseguramiento. |

---

## 🔐 Control de acceso por roles (RBAC)

MOBE Intelligence segmenta la información según el perfil del usuario:

| Rol | Alcance de datos | Enfoque |
|---|---|---|
| **Administrador** | Toda la organización | Gestión de accesos y visión completa. |
| **Gestión Humana (RRHH)** | Toda la organización | Demografía, rotación, absentismo, salud, liquidaciones. |
| **Finanzas** | Toda la organización | Costos, estructura salarial, facturación, liquidaciones. |
| **Director de Área** | Solo su dirección | Cockpit operativo acotado a su equipo. |

La pantalla de ingreso incluye un **bloque de Acceso Rápido**: seleccionas un perfil,
sus credenciales se copian al formulario y la sesión inicia automáticamente — ideal para
demostrar cada rol en segundos.

---

## 🚀 Ejecutar localmente

**Requisitos:** Node.js 18+

```bash
npm install
npm run dev
```

La app queda disponible en `http://localhost:3000`. No requiere claves, backend ni
conexiones externas: el dataset se genera en el cliente de forma determinista.

### Build de producción

```bash
npm run build     # genera /dist
npm run preview   # sirve el build localmente
```

---

## ☁️ Despliegue en Vercel (vía GitHub)

1. Sube el proyecto a un repositorio de GitHub:
   ```bash
   git init
   git add .
   git commit -m "MOBE Intelligence — demo comercial"
   git branch -M main
   git remote add origin https://github.com/<tu-usuario>/mobe-intelligence.git
   git push -u origin main
   ```
2. En [vercel.com](https://vercel.com) → **Add New → Project** → importa el repo.
3. Vercel detecta **Vite** automáticamente (ya incluido en `vercel.json`).
   - Build Command: `npm run build`
   - Output Directory: `dist`
4. **Deploy.** No hay variables de entorno que configurar.

---

## 🧱 Stack técnico

- **React 19** + **TypeScript** con Vite.
- **Recharts** para visualizaciones.
- **Tailwind CSS** para el sistema de diseño.
- **xlsx-js-style** para exportaciones a Excel.
- Dataset sintético determinista (sin dependencias de red en runtime).

---

<div align="center">
<sub>© MOBE Services Group · MOBE Intelligence — demo comercial. Datos ficticios.</sub>
</div>
