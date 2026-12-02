


export default function SiteFooter() {
  return (
    <footer className="border-t bg-white">
      <div className="mx-auto max-w-6xl px-4 py-4 text-xs text-gray-500 sm:px-6">
        Datos:{' '}
        <a
          href="https://archive.ics.uci.edu/dataset/502/online+retail+ii"
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-2 hover:text-gray-800"
        >
          Online Retail II
        </a>{' '}
        (UCI, CC BY 4.0). Modelos implementados en TypeScript.
      </div>
    </footer>
  );
}
