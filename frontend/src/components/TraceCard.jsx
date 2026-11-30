import { Link } from "react-router-dom";

function TraceCard({ trace }) {
    return (
        <Link
            to={`/traces/${trace.trace_id}`}
            className="block rounded-3xl border border-slate-200 bg-white p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:border-slate-800 dark:bg-slate-900/70"
        >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                    <p className="break-all font-mono text-sm text-slate-700 dark:text-slate-200">
                        {trace.trace_id}
                    </p>

                    <div className="mt-2 flex flex-wrap gap-2">
                        <span className="rounded-full bg-indigo-500/10 px-3 py-1 text-xs font-bold text-indigo-500">
                            {trace.span_count} spans
                        </span>

                        <span className="rounded-full bg-cyan-500/10 px-3 py-1 text-xs font-bold text-cyan-500">
                            {trace.total_latency_ms} ms
                        </span>
                    </div>
                </div>

                <div className="text-sm font-bold text-cyan-500">
                    View trace →
                </div>
            </div>
        </Link>
    );
}

export default TraceCard;