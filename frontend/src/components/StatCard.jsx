function StatCard({ title, value, label }) {
    return (
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:border-slate-800 dark:bg-slate-900/70">
            <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                {title}
            </p>

            <h2 className="mt-3 text-4xl font-black tracking-tight">
                {value}
            </h2>

            <span className="mt-2 block text-sm font-semibold text-cyan-500">
                {label}
            </span>
        </div>
    );
}

export default StatCard;