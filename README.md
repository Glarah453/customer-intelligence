# Customer Intelligence Platform

Plataforma para analizar el comportamiento de los clientes de un retailer online. Segmenta la base, mide la retención por cohortes, predice el valor futuro de cada cliente (CLV) y estima quiénes están por abandonar. Al cruzar ambos modelos, muestra a quién conviene contactar primero.

**Demo en vivo:** https://customer-intelligence-sigma.vercel.app/

Todo está escrito en TypeScript: la aplicación (Next.js + Tailwind + Recharts) y también los modelos de ML, que se implementaron desde cero. Se publica gratis en Vercel + Neon, y el entrenamiento se ejecuta en local.

## El problema

Una empresa de retail tiene miles de clientes, pero no sabe cuáles son los más rentables, cuáles están dejando de comprar ni a quiénes responderían mejor a una campaña. Este proyecto responde esas preguntas con un flujo completo: datos → segmentación → valor → riesgo → acción.

## Capturas

| | |
|---|---|
| ![Análisis exploratorio](docs/img/datos.png) | ![Segmentos](docs/img/segmentos.png) |
| ![Cohortes](docs/img/cohortes.png) | ![CLV](docs/img/clv.png) |
| ![Churn](docs/img/churn.png) | ![Entrenar](docs/img/entrenar.png) |

Diseño responsivo (escritorio y móvil):

<!-- ![Vista móvil](docs/img/movil.png) -->
![Vista móvil Gif](docs/img/movil.gif)

Entrenamiento ejecutándose en local:

![Entrenamiento local](docs/img/entrenamiento.gif)

## Qué incluye

| Ruta | Contenido |
|---|---|
| `/datos` | Análisis exploratorio: estadísticos, estacionalidad, concentración de ingresos, países |
| `/` | Segmentación RFM por reglas (7 segmentos) |
| `/kmeans` | Segmentación con K-Means (5 clusters) y comparación con RFM |
| `/cohorts` | Matriz de cohortes y retención a 12 meses |
| `/clv` | Customer Lifetime Value a 12 meses (BG/NBD + Gamma-Gamma) con validación sobre datos reales |
| `/churn` | Riesgo de abandono y lista de clientes por valor en riesgo |
| `/train` | Entrenamiento de K-Means, con codo, silhouette y perfiles. Solo funciona en local |

## Hallazgos principales

- **Base analizada:** 5.878 clientes y 36.969 órdenes entre diciembre de 2009 y diciembre de 2011.
- **Concentración del valor:** el 10% de clientes con mayor CLV concentra el 59% del CLV a 12 meses. K-Means aísla un grupo VIP de 482 clientes (8% de la base) con un gasto medio de £20.9k.
- **CLV:** el modelo predijo 8.330 compras en las 26 semanas siguientes a la fecha de calibración, y hubo 8.730 (−4,6%). Su error absoluto medio por cliente es un 30% menor que el de la regla "seguirá comprando a su ritmo histórico".
- **Churn:** AUC de 0,757 en una prueba temporal, frente a 0,655 de la regla "más días sin comprar". El 20% de clientes de mayor riesgo abandona un 67% de las veces, contra un 38% en general.
- **Acción:** se estima el valor en riesgo (puntaje de abandono × CLV) para priorizar a quién contactar.

## Arquitectura

```mermaid
flowchart LR
  A[Dataset Online Retail II] -->|scripts/seed.ts| B[(Neon Postgres)]
  B -->|scripts/train-*.ts, en local| C[Segmentos, CLV, churn y métricas]
  C -->|se guardan en| B
  B -->|solo lectura + caché| D[Next.js en Vercel]
```

### Decisiones de diseño

- **Entrenar en local, mostrar en producción.** Las funciones serverless tienen límite de tiempo y memoria, y no son un buen lugar para entrenar modelos. Los scripts de entrenamiento corren en el computador, leen y escriben en Neon, y la web publicada solo lee los resultados. Cada ejecución crea una corrida versionada (`model_runs`) que se activa solo si todo terminó bien, así un entrenamiento fallido nunca deja el sitio a medias.
- **Doble protección del entrenamiento.** La sección "Entrenar" se deshabilita con la variable `TRAINING_ENABLED=false` y además se bloquea si detecta que corre en Vercel. Se deja visible en producción para mostrar los resultados del modelo.
- **Todo en TypeScript.** El proyecto debía desplegarse gratis en Vercel con un solo stack. No existen equivalentes maduros de XGBoost o LightGBM en TypeScript, así que se implementaron los modelos a mano y se priorizaron los interpretables (regresión logística, BG/NBD).
- **Cálculo pesado en SQL.** RFM, cohortes y el análisis exploratorio se resuelven con consultas SQL sobre Postgres. El código de aplicación solo agrupa y presenta.
- **Next.js 16 con Cache Components.** Las páginas se prerenderizan y se cachean con `'use cache'` (una hora). Los datos solo cambian cuando se reentrena.
- **Validación hacia adelante en el tiempo.** Los modelos de CLV y churn se evalúan con cortes temporales, sin mezclar pasado y futuro, para evitar fugas de información.

## Metodología

### RFM

Fecha de referencia: 2011-12-10 (el día siguiente a la última compra del dataset). Recencia en días, frecuencia como número de órdenes y monto como gasto total. Cada dimensión se puntúa de 1 a 5 por quintiles, y se asignan siete segmentos por reglas sobre recencia y frecuencia: Campeones, Leales, Nuevos / prometedores, No puedo perderlos, En riesgo, Hibernando y Necesitan atención.

### K-Means

- Variables RFM transformadas con `log1p` y estandarizadas (z-score), porque frecuencia y monto tienen colas muy largas.
- Se prueba k de 2 a 8, con 5 inicializaciones `k-means++` por cada k (se conserva la de menor inercia) y silhouette calculado de forma exacta.
- Se eligió **k = 5**. Por silhouette, k = 4 es algo mejor (0,366 contra 0,346), pero en k = 4 el grupo de mayor valor (1.198 clientes, gasto medio de unos £11k) mezcla perfiles muy distintos. k = 5 separa una élite de 482 clientes.

| Segmento | Clientes | Recencia | Frecuencia | Gasto medio |
|---|---|---|---|---|
| VIP | 482 | 23 d | 32,3 | £20.926 |
| Leales | 1.273 | 41 d | 8,8 | £3.416 |
| Nuevos / recientes | 1.121 | 36 d | 2,3 | £644 |
| En riesgo | 1.335 | 281 d | 4,1 | £1.584 |
| Perdidos | 1.667 | 425 d | 1,3 | £283 |

### Cohortes y retención

La cohorte de un cliente es el mes de su primera compra. La matriz muestra qué porcentaje de cada cohorte vuelve a comprar en cada uno de los 12 meses siguientes. Los meses futuros sin datos se muestran en gris (no como 0%), el último mes del dataset se excluye por estar incompleto, y los promedios se ponderan por tamaño de cohorte excluyendo la primera (2009-12), que mezcla clientes nuevos con clientes que ya existían antes del dataset.

### CLV: BG/NBD + Gamma-Gamma

Implementados desde cero en TypeScript: log-verosimilitud con `lgamma` de Lanczos, optimizador Nelder-Mead con reinicios sobre parámetros en escala logarítmica y función hipergeométrica de Gauss por serie.

- **BG/NBD** predice las compras esperadas en los próximos 12 meses y la probabilidad de que el cliente siga activo. Parámetros ajustados: r = 0,612; α = 6,934; a = 0,131; b = 2,219.
- **Gamma-Gamma** predice el valor por compra, mezclando lo observado con la media poblacional. Parámetros: p = 1,755; q = 3,817; v = 603,2. Se verificó el supuesto de independencia entre frecuencia y valor por compra (correlación de 0,015).
- **CLV a 12 meses** = compras esperadas × valor esperado por compra. Total estimado: £9,34 M, con un promedio de £1.588 por cliente.

**Validación:** el modelo se calibró con datos hasta 2011-06-11 y se comparó con lo que ocurrió en las 26 semanas siguientes (4.976 clientes).

| | Predicho | Real | Diferencia |
|---|---|---|---|
| Compras | 8.330 | 8.730 | −4,6% |
| Ingresos | £3,87 M | £4,58 M | −15,5% |

Error absoluto medio por cliente: 1,171 (modelo) contra 1,672 (ritmo histórico), con una correlación de 0,861 entre compras predichas y reales. El modelo acierta en todos los tramos de frecuencia previa, con desviaciones de hasta un 7%.

### Churn

- **Definición:** un cliente está *activo* si compró en los últimos 180 días, y *abandona* si no compra nada en los 90 días siguientes.
- **Datos de entrenamiento:** se toman "fotos" de la base en distintas fechas de corte, con variables calculadas solo con lo que se sabía ese día y la etiqueta según lo que ocurrió después. 10 cortes mensuales entrenan el modelo (jun 2010 a mar 2011, 30.968 filas), el corte de 2011-06-10 elige la regularización (2.639 filas) y el de 2011-09-11 se reserva para la prueba final (2.784 filas). Las ventanas de etiquetas no se solapan.
- **Variables (10):** recencia, frecuencia, gasto total, ticket medio, antigüedad, órdenes y gasto de los últimos 90 días, órdenes de los 90 días anteriores (tendencia), retraso respecto del propio ritmo de compra y compra única.
- **Modelo:** regresión logística con regularización L2, ajustada por IRLS (Newton), escrita desde cero.

| Método (AUC en la prueba) | AUC |
|---|---|
| Regresión logística | **0,757** |
| Regla "más días sin comprar" | 0,655 |
| 1 − P(activo) del BG/NBD | 0,538 |

En el 20% de clientes de mayor riesgo, abandona el 67% (la tasa general es del 38%): un lift de 1,76 que cubre el 35% de todos los abandonos. El modelo final puntúa a los 3.477 clientes activos al 2011-12-10, y 470 quedan con riesgo alto (≥70%).

## Limitaciones

- **Clientes mayoristas.** UCI indica que muchos clientes del dataset son mayoristas, así que los ingresos tienen colas muy largas. Unos pocos clientes atípicos dominan los extremos del CLV (por ejemplo, un cliente con solo 2 órdenes y £168k de gasto histórico).
- **El CLV subestima los ingresos** en la validación (−15,5%), aunque acierta en el número de compras. Probablemente el Gamma-Gamma acerca a los clientes de gasto muy alto hacia el promedio. Además, la validación cubre 26 semanas y el CLV proyecta 52.
- **El churn sobreestima las probabilidades:** en la prueba predijo un 48% de abandono contra un 38% real, aunque ordena muy bien (en la calibración por deciles, el decil 1 predice un 78% y observa un 76%, y el decil 10 predice un 8% y observa un 5%). La causa más probable es la estacionalidad: septiembre a diciembre es temporada alta, y con solo dos años de datos no se puede aprender el patrón. Por eso se presenta como un puntaje para priorizar, y el valor en riesgo es una cota alta.
- **Coeficientes colineales.** Recencia, retraso y órdenes recientes miden cosas parecidas, así que cada peso del modelo de churn no debe interpretarse por separado (la recencia sale con signo negativo por esa razón).
- **El BG/NBD no es un clasificador de churn.** Se incluye como línea base, pero asigna P(activo) = 1 a todos los clientes de compra única, y no se diseñó para esta tarea.
- **Primera cohorte inflada** (2009-12) y último mes incompleto (el dataset termina el 9 de diciembre de 2011).
- **Datos agregados por factura.** No se guardaron las líneas de producto, así que no hay análisis por producto ni recomendaciones.
- **Reentrenamiento manual.** El sitio muestra el último entrenamiento; las páginas se cachean una hora, y para ver un reentrenamiento al instante hay que redesplegar.

## Cómo ejecutarlo en local

Requisitos: Node.js 20 o superior, una base Postgres (el proyecto usa Neon, en su plan gratuito) y el dataset.

1. **Dataset.** Descarga Online Retail II desde UCI (ver "Datos y licencia") y déjalo en `data/` (que está en `.gitignore`). El nombre y el formato esperados están en `scripts/seed.ts`.
2. **Variables de entorno.** Crea un archivo `.env`:

   ```
   DATABASE_URL=postgresql://usuario:clave@host/base
   TRAINING_ENABLED=true
   ```

3. **Instalar, crear las tablas y cargar los datos:**

   ```bash
   pnpm install
   pnpm run db:push
   pnpm run seed
   ```

4. **Entrenar los modelos.** Cada script guarda su resultado en la base:

   ```bash
   pnpm run train:rfm
   pnpm run train:kmeans -- --k=5
   pnpm run train:clv
   pnpm run train:churn
   ```

5. **Levantar la aplicación:**

   ```bash
   pnpm run dev
   ```

   También se puede entrenar K-Means desde la página `/train`, con `TRAINING_ENABLED=true`.

### Despliegue

Se despliega en Vercel importando el repositorio. Variables de entorno: `DATABASE_URL` y `TRAINING_ENABLED=false`.

## Estructura del proyecto

```
app/
  page.tsx            Segmentos (RFM)
  kmeans/             Segmentos (K-Means)
  cohorts/            Cohortes y retención
  clv/                Customer Lifetime Value
  churn/              Riesgo de abandono
  datos/              Análisis exploratorio
  train/              Entrenamiento (solo local)
components/           Gráficos, tablas y navegación
db/                   Esquema (Drizzle) y cliente
lib/
  rfm.ts              Cálculo de RFM en SQL
  clv.ts              BG/NBD, Gamma-Gamma, optimizador y funciones especiales
  ml.ts               Regresión logística (IRLS), AUC y álgebra lineal
  cohorts.ts, eda.ts, dashboard.ts, ...   Consultas con caché
scripts/
  seed.ts             Carga del dataset
  train-rfm.ts, train-kmeans.ts, train-clv.ts, train-churn.ts
```

## Stack

Next.js 16 (App Router, Cache Components) · React · TypeScript · Tailwind CSS · Recharts · Drizzle ORM · Neon (Postgres serverless) · `ml-kmeans` · `simple-statistics` · Vercel

## Datos y licencia

Los datos provienen de **Online Retail II**, que contiene las transacciones de una tienda online del Reino Unido entre el 1 de diciembre de 2009 y el 9 de diciembre de 2011. Para el análisis se excluyeron cancelaciones, registros sin cliente y líneas con cantidad o precio menor o igual a cero, y las líneas se agregaron por factura.

> Chen, D. (2012). *Online Retail II* [Dataset]. UCI Machine Learning Repository. https://doi.org/10.24432/C5CG6D

Disponible en https://archive.ics.uci.edu/dataset/502/online+retail+ii bajo licencia Creative Commons Attribution 4.0 (CC BY 4.0).

## Posibles extensiones

- Sistema de recomendación, cargando las líneas de producto.
- Análisis de campañas: medir si contactar al segmento en riesgo mejora la retención.
- Segmentación dinámica y procesamiento periódico de clientes nuevos.
- Variables estacionales en el modelo de churn, con más años de historia.
- Comparar con modelos de gradient boosting entrenados fuera de TypeScript.
