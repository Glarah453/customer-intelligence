import type { ReactNode } from 'react';

const UCI_URL = 'https://archive.ics.uci.edu/dataset/502/online+retail+ii';
const DOI_URL = 'https://doi.org/10.24432/C5CG6D';
const LICENSE_URL = 'https://creativecommons.org/licenses/by/4.0/';

function ExtLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="font-medium text-blue-600 underline underline-offset-2 hover:text-blue-800"
    >
      {children}
    </a>
  );
}

type Props = { customers: number; orders: number; firstDay: string; lastDay: string };

export default function DatasetCard({ customers, orders, firstDay, lastDay }: Props) {
  const fmt = (n: number) => n.toLocaleString('en-GB');

  const items: { label: string; value: ReactNode }[] = [
    {
      label: 'Fuente',
      value: (
        <>
          <ExtLink href={UCI_URL}>UCI Machine Learning Repository</ExtLink>, donado por Daqing Chen
        </>
      ),
    },
    {
      label: 'Licencia',
      value: <ExtLink href={LICENSE_URL}>Creative Commons Attribution 4.0 (CC BY 4.0)</ExtLink>,
    },
    {
      label: 'Datos originales',
      value: '1.067.371 líneas de factura (dos años de actividad)',
    },
    {
      label: 'Datos usados aquí',
      value: `${fmt(orders)} órdenes de ${fmt(customers)} clientes`,
    },
    {
      label: 'Limpieza',
      value:
        'Se excluyeron cancelaciones, registros sin cliente y líneas con cantidad o precio menor o igual a cero.',
    },
    {
      label: 'Agregación',
      value:
        'Las líneas de producto se sumaron por factura, así que el análisis es por cliente y orden, no por producto.',
    },
  ];

  return (
    <section className="rounded-xl border border-blue-200 bg-blue-50/60 p-4 shadow-sm sm:p-5">
      <h2 className="font-medium text-blue-950">Sobre los datos</h2>
      <p className="mt-1 text-sm text-gray-700">
        Este proyecto usa <b>Online Retail II</b>: transacciones reales de una tienda online del Reino Unido que
        vende artículos de regalo, entre el {firstDay} y el {lastDay}. Según la fuente, muchos de sus clientes son
        mayoristas.
      </p>

      <dl className="mt-3 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
        {items.map((it) => (
          <div key={it.label}>
            <dt className="text-xs text-gray-500">{it.label}</dt>
            <dd className="text-gray-800">{it.value}</dd>
          </div>
        ))}
      </dl>

      <p className="mt-3 border-t border-blue-100 pt-3 text-xs text-gray-500">
        Cita: Chen, D. (2012). <i>Online Retail II</i> [Dataset]. UCI Machine Learning Repository.{' '}
        <ExtLink href={DOI_URL}>https://doi.org/10.24432/C5CG6D</ExtLink>
      </p>
    </section>
  );
}
