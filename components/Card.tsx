export default function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
      <h2 className="text-zinc-400 text-xs font-semibold uppercase tracking-widest mb-4">{title}</h2>
      {children}
    </div>
  );
}
