import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getTraces, deleteTrace } from "../api/api";

function Traces() {
    const [traces, setTraces] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    async function loadTraces() {
        try {
            setLoading(true);
            setError("");

            const res = await getTraces();
            setTraces(res.data || []);
        } catch (err) {
            console.log(err);
            setError("Failed to load traces from TracePilot backend");
        } finally {
            setLoading(false);
        }
    }

    async function handleDelete(traceId) {
        const ok = window.confirm(
            "Delete this trace along with all related logs, incidents and RCA reports?"
        );

        if (!ok) return;

        try {
            await deleteTrace(traceId);
            loadTraces();
        } catch (err) {
            console.log(err);
            alert("Failed to delete trace.");
        }
    }

    useEffect(() => {
        loadTraces();
    }, []);

    function formatDate(value) {
        if (!value) return "-";
        return new Date(value).toLocaleString();
    }

    function getStatus(trace) {
        const errorCount = Number(trace.error_count || 0);

        if (errorCount > 0) {
            return {
                text: "Failed",
                className: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300"
            };
        }

        return {
            text: "Success",
            className: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300"
        };
    }

    if (loading) {
        return (
            <div className="p-6">
                <p className="text-gray-500 dark:text-gray-300">
                    Loading traces...
                </p>
            </div>
        );
    }

    return (
        <div className="p-6 space-y-6">
            <div className="flex items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                        Traces
                    </h1>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        Complete request journeys across microservices.
                    </p>
                </div>

                <button
                    onClick={loadTraces}
                    className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-700"
                >
                    Refresh
                </button>
            </div>

            {error && (
                <div className="p-4 rounded-lg bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300">
                    {error}
                </div>
            )}

            {traces.length === 0 ? (
                <div className="rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-5">
                    <p className="text-gray-500 dark:text-gray-400">
                        No traces found. Run one request using POST http://localhost:7000/demo/order.
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-4">
                    {traces.map((trace) => {
                        const status = getStatus(trace);

                        return (
                            <Link
                                key={trace.trace_id}
                                to={`/traces/${trace.trace_id}`}
                                className="block rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-5 hover:border-blue-500 dark:hover:border-blue-500 transition"
                            >
                                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                                    <div className="flex flex-col gap-3">
                                        <div className="flex items-center gap-3 flex-wrap">
                                            <h2 className="font-semibold text-gray-900 dark:text-white">
                                                Trace
                                            </h2>

                                            <span className={`text-xs px-2 py-1 rounded-full ${status.className}`}>
                                                {status.text}
                                            </span>
                                        </div>

                                        <p className="text-sm text-gray-500 dark:text-gray-400 break-all">
                                            {trace.trace_id}
                                        </p>

                                        <button
                                            onClick={(e) => {
                                                e.preventDefault();
                                                e.stopPropagation();
                                                handleDelete(trace.trace_id);
                                            }}
                                            className="w-fit rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-700"
                                        >
                                            Delete Trace
                                        </button>
                                    </div>

                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                                        <div>
                                            <p className="text-gray-500 dark:text-gray-400">
                                                Spans
                                            </p>
                                            <p className="font-semibold text-gray-900 dark:text-white">
                                                {trace.total_spans || 0}
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-gray-500 dark:text-gray-400">
                                                Errors
                                            </p>
                                            <p className="font-semibold text-gray-900 dark:text-white">
                                                {trace.error_count || 0}
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-gray-500 dark:text-gray-400">
                                                Max Duration
                                            </p>
                                            <p className="font-semibold text-gray-900 dark:text-white">
                                                {trace.max_duration_ms || 0} ms
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-gray-500 dark:text-gray-400">
                                                Started
                                            </p>
                                            <p className="font-semibold text-gray-900 dark:text-white">
                                                {formatDate(trace.started_at)}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </Link>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

export default Traces;