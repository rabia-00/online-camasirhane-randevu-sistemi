export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <section className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-sky-700">
          Çamaşırhane Randevu Sistemi
        </p>
        <h1 className="mt-4 text-3xl font-bold text-slate-950 sm:text-4xl">
          Çamaşırhaneyi planla, sıranı kaybetme
        </h1>
        <p className="mt-4 text-slate-600">
          Makinelerin uygun saatlerini gör, randevunu al ve yıkama süresini
          verimli kullan.
        </p>
      </section>
    </main>
  );
}
