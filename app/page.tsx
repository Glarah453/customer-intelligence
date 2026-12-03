import Link from 'next/link';
import { getChurn } from '@/lib/churn-data';
import { getClv } from '@/lib/clv-data';
import { getEda } from '@/lib/eda';

const GITHUB_URL = 'https://github.com/TU-USUARIO/customer-intelligence'; // cambia TU-USUARIO

const gbp = (n: number) =>
  n >= 1_000_000 ? `£${(n / 1_000_000).toFixed(1)}M` : `£${Math.round(n).toLocaleString('en-GB')}`;
const signed = (n: number) => `${n >= 0 ? '+' : ''}${(n * 100).toFixed(1)}%`;

const SECTIONS = [
  { href: '/datos', title: 'Datos', question: '¿Con qué trabajamos?', text: 'Exploración del dataset: estadísticos, estacionalidad y concentración de ingresos.' },
  { href: '/rfm', title: 'Segmentos', question: '¿Quiénes son mis clientes?', text: 'RFM por reglas y K-Means para distinguir VIP, leales, en riesgo y perdidos.' },
  { href: '/cohorts', title: 'Cohortes', question: '¿Cuánto tiempo siguen comprando?', text: 'Retención mensual de cada grupo de clientes según su primera compra.' },
  { href: '/clv', title: 'CLV', question: '¿Cuánto valdrá cada cliente?', text: 'Valor esperado a 12 meses, validado contra lo que realmente ocurrió.' },
  { href: '/churn', title: 'Churn', question: '¿Quién está por irse?', text: 'Riesgo de abandono y lista de clientes a contactar según su valor en riesgo.' },
  { href: '/train', title: 'Entrenar', question: '¿Cómo se entrenan los modelos?', text: 'Codo, silhouette y perfiles de K-Means. El entrenamiento corre solo en local.' },
];

const STEPS = [
  { n: '1', title: 'Se entrena en local', text: 'Scripts en TypeScript calculan segmentos, CLV y churn sobre la base de datos.' },
  { n: '2', title: 'Se guarda en Neon', text: 'Cada entrenamiento queda como una corrida versionada, que solo se activa si termina bien.' },
  { n: '3', title: 'La web solo lee', text: 'Next.js en Vercel muestra los resultados desde caché, sin ejecutar ML en el servidor.' },
];

export default async function Home() {
  const [eda, clv, churn] = await Promise.all([getEda(), getClv(), getChurn()]);

  const kpis = [
    { label: 'Clientes analizados', value: eda.summary.customers.toLocaleString('en-GB') },
    { label: 'Órdenes', value: eda.summary.orders.toLocaleString('en-GB') },
    ...(clv
      ? [
          { label: 'CLV a 12 meses', value: gbp(clv.total) },
          { label: 'Top 10% concentra', value: `${(clv.topDecileShare * 100).toFixed(0)}% del CLV` },
        ]
      : []),
    ...(churn ? [{ label: 'AUC del modelo de churn', value: churn.metrics.test.aucModel.toFixed(3) }] : []),
  ];

  // Limitaciones con las cifras reales de cada modelo
  const notes: string[] = [
    'Muchos clientes del dataset son mayoristas: unos pocos casos atípicos dominan los extremos del CLV.',
  ];
  if (clv) {
    const v = clv.validation;
    notes.push(
      `CLV: acierta el número de compras (${signed(v.predictedPurchases / v.actualPurchases - 1)}) pero subestima los ingresos (${signed(v.predictedRevenue / v.actualRevenue - 1)}) en la validación.`,
    );
  }
  if (churn) {
    const t = churn.metrics.test;
    const avgPred = t.calibration.reduce((s, c) => s + c.predicted, 0) / t.calibration.length;
    notes.push(
      `Churn: ordena bien a los clientes, pero sobreestima la probabilidad (${(avgPred * 100).toFixed(0)}% predicho frente a ${(t.baseRate * 100).toFixed(0)}% real). Se usa para priorizar, no como probabilidad exacta.`,
    );
  }

  return (
    <main className="mx-auto max-w-6xl space-y-8 p-4 sm:p-6">
      <section className="rounded-2xl bg-blue-700 p-6 text-white sm:p-10">
        <h1 className="text-2xl font-semibold sm:text-4xl">Customer Intelligence Platform</h1>
        <p className="mt-3 max-w-2xl text-sm text-blue-50 sm:text-base">
          Qué clientes valen más, cuáles se están yendo y a quiénes contactar primero. Segmentación, cohortes, CLV
          y riesgo de abandono sobre transacciones reales de un retailer online, con modelos implementados desde
          cero en TypeScript.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/rfm"
            className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50"
          >
            Ver segmentos
          </Link>
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg border border-white/60 px-4 py-2 text-sm font-medium text-white hover:bg-white/10"
          >
            Código en GitHub
          </a>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-xl border bg-white p-4 shadow-sm">
            <p className="text-xs text-gray-500">{k.label}</p>
            <p className="mt-1 text-lg font-semibold sm:text-xl">{k.value}</p>
          </div>
        ))}
      </section>

      <section>
        <h2 className="mb-3 font-medium">Qué responde cada sección</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SECTIONS.map((s) => (
            <Link
              key={s.href}
              href={s.href}
              className="rounded-xl border bg-white p-4 shadow-sm transition hover:border-blue-300 hover:shadow"
            >
              <p className="text-xs font-medium text-blue-600">{s.title}</p>
              <p className="mt-1 font-medium">{s.question}</p>
              <p className="mt-1 text-sm text-gray-600">{s.text}</p>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-3 font-medium">Cómo funciona</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {STEPS.map((s) => (
            <div key={s.n} className="rounded-xl border bg-white p-4 shadow-sm">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-xs font-medium text-white">
                {s.n}
              </span>
              <p className="mt-2 font-medium">{s.title}</p>
              <p className="mt-1 text-sm text-gray-600">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border bg-white p-4 shadow-sm">
        <h2 className="font-medium">Lo que hay que saber</h2>
        <p className="mb-2 text-xs text-gray-500">
          Los modelos tienen límites, y conviene mostrarlos junto con los resultados.
        </p>
        <ul className="list-disc space-y-1 pl-5 text-sm text-gray-700">
          {notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      </section>
    </main>
  );
}
