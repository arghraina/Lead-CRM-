import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { getTraceDetails } from "../api/api";

function TraceDetails() {
    const { traceId } = useParams();

    const [spans, setSpans] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    async function loadTrace() {
        try {
            setLoading(true);
            setError("");

            const res = await getTraceDetails(traceId);
            setSpans(res.data || []);
        } catch (err) {
            console.log(err);
            setError("Failed to load trace details");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadTrace();
    }, [traceId]);

    function formatDate(value) {
        if (!value) return "-";
        return new Date(value).toLocaleString();
    }

    function isErrorSpan(span) {
        return Number(span.is_error) === 1 || span.is_error === true;
    }

    function getStartedTime(span) {
        if (!span.started_at) return 0;
        return new Date(span.started_at).getTime();
    }

    function getEndedTime(span) {
        if (!span.ended_at) return getStartedTime(span) + Number(span.duration_ms || 0);
        return new Date(span.ended_at).getTime();
    }

    function getTraceStartTime() {
        if (spans.length === 0) return null;

        let mn = Infinity;

        for (const span of spans) {
            const t = getStartedTime(span);
            if (t) mn = Math.min(mn, t);
        }

        return mn === Infinity ? null : mn;
    }

    function getTraceEndTime() {
        if (spans.length === 0) return null;

        let mx = 0;

        for (const span of spans) {
            const t = getEndedTime(span);
            if (t) mx = Math.max(mx, t);
        }

        return mx || null;
    }

    function getTraceDuration() {
        const start = getTraceStartTime();
        const end = getTraceEndTime();

        if (!start || !end) return 1;

        return Math.max(end - start, 1);
    }

    function getOffsetPercent(span) {
        const traceStart = getTraceStartTime();

        if (!traceStart || !span.started_at) return 0;

        const offset = getStartedTime(span) - traceStart;
        return Math.max(0, Math.min(100, (offset / getTraceDuration()) * 100));
    }

    function getWidthPercent(span) {
        const duration = Number(span.duration_ms || 0);
        const width = (duration / getTraceDuration()) * 100;

        return Math.max(2, Math.min(100, width));
    }

    function buildTraceTree() {
        const bySpanId = {};
        const children = {};
        const roots = [];

        const sortedSpans = [...spans].sort((a, b) => {
            return getStartedTime(a) - getStartedTime(b);
        });

        for (const span of sortedSpans) {
            bySpanId[span.span_id] = span;
            children[span.span_id] = [];
        }

        for (const span of sortedSpans) {
            if (span.parent_span_id && bySpanId[span.parent_span_id]) {
                children[span.parent_span_id].push(span);
            } else {
                roots.push(span);
            }
        }

        for (const spanId in children) {
            children[spanId].sort((a, b) => {
                return getStartedTime(a) - getStartedTime(b);
            });
        }

        return { roots, children };
    }

    function getLevelPadding(level) {
        return `${level * 28}px`;
    }

    function renderSpanNode(span, level, tree) {
        const childSpans = tree.children[span.span_id] || [];
        const error = isErrorSpan(span);

        return (
            <div key={span.id} className="space-y-3">
                <div
                    className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4"
                    style={{ marginLeft: getLevelPadding(level) }}
                >
                    <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
                        <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                                <span
                                    className={
                                        error
                                            ? "w-3 h-3 rounded-full bg-red-500"
                                            : "w-3 h-3 rounded-full bg-green-500"
                                    }
                                />

                                <span className="font-semibold text-gray-900 dark:text-white">
                                    {span.service_name}
                                </span>

                                <span className="text-xs px-2 py-1 rounded-full bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                                    {span.method || "-"} {span.route_path || "-"}
                                </span>

                                <span
                                    className={
                                        error
                                            ? "text-xs px-2 py-1 rounded-full bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300"
                                            : "text-xs px-2 py-1 rounded-full bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300"
                                    }
                                >
                                    {span.status_code || "-"}
                                </span>
                            </div>

                            <div className="mt-2 grid grid-cols-1 lg:grid-cols-2 gap-1 text-xs text-gray-500 dark:text-gray-400">
                                <p className="break-all">
                                    span: {span.span_id}
                                </p>

                                <p className="break-all">
                                    parent: {span.parent_span_id || "-"}
                                </p>
                            </div>

                            {span.error_message && (
                                <p className="mt-3 text-sm text-red-600 dark:text-red-300">
                                    {span.error_message}
                                </p>
                            )}
                        </div>

                        <div className="text-sm text-gray-600 dark:text-gray-300 whitespace-nowrap">
                            {span.duration_ms || 0} ms
                        </div>
                    </div>

                    <div className="mt-4">
                        <div className="h-4 rounded-full bg-gray-100 dark:bg-gray-800 relative overflow-hidden">
                            <div
                                className={
                                    error
                                        ? "absolute top-0 h-4 rounded-full bg-red-500"
                                        : "absolute top-0 h-4 rounded-full bg-blue-500"
                                }
                                style={{
                                    left: `${getOffsetPercent(span)}%`,
                                    width: `${getWidthPercent(span)}%`
                                }}
                            />
                        </div>

                        <div className="mt-1 flex justify-between text-[11px] text-gray-400 dark:text-gray-500">
                            <span>{formatDate(span.started_at)}</span>
                            <span>{span.duration_ms || 0} ms</span>
                        </div>
                    </div>
                </div>

                {childSpans.map((child) => renderSpanNode(child, level + 1, tree))}
            </div>
        );
    }

    const tree = buildTraceTree();

    const totalSpans = spans.length;
    const errorSpans = spans.filter((span) => isErrorSpan(span)).length;
    const servicesCount = new Set(spans.map((span) => span.service_name)).size;
    const traceDuration = getTraceDuration();

    if (loading) {
        return (
            <div className="p-6">
                <p className="text-gray-500 dark:text-gray-300">
                    Loading trace details...
                </p>
            </div>
        );
    }

    return (
        <div className="p-6 space-y-6">
            <div className="flex items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                        Trace Details
                    </h1>

                    <p className="text-sm text-gray-500 dark:text-gray-400 break-all">
                        {traceId}
                    </p>
                </div>

                <button
                    onClick={loadTrace}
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

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="rounded-xl p-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        Total Spans
                    </p>
                    <p className="text-3xl font-bold text-gray-900 dark:text-white">
                        {totalSpans}
                    </p>
                </div>

                <div className="rounded-xl p-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        Error Spans
                    </p>
                    <p className="text-3xl font-bold text-gray-900 dark:text-white">
                        {errorSpans}
                    </p>
                </div>

                <div className="rounded-xl p-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        Services
                    </p>
                    <p className="text-3xl font-bold text-gray-900 dark:text-white">
                        {servicesCount}
                    </p>
                </div>

                <div className="rounded-xl p-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        Duration
                    </p>
                    <p className="text-3xl font-bold text-gray-900 dark:text-white">
                        {traceDuration} ms
                    </p>
                </div>
            </div>

            <div className="rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-5">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 mb-5">
                    <div>
                        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                            Trace Tree & Waterfall
                        </h2>

                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            Parent-child request flow across services.
                        </p>
                    </div>

                    <div className="text-sm text-gray-500 dark:text-gray-400">
                        Started: {formatDate(getTraceStartTime())}
                    </div>
                </div>

                {spans.length === 0 ? (
                    <p className="text-gray-500 dark:text-gray-400">
                        No spans found for this trace.
                    </p>
                ) : (
                    <div className="space-y-4 overflow-x-auto pb-2">
                        <div className="min-w-[760px] space-y-4">
                            {tree.roots.map((root) => renderSpanNode(root, 0, tree))}
                        </div>
                    </div>
                )}
            </div>

            <div className="rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-5">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                    Raw Spans
                </h2>

                {spans.length === 0 ? (
                    <p className="text-gray-500 dark:text-gray-400">
                        No spans found.
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="min-w-full text-sm">
                            <thead>
                                <tr className="text-left text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-gray-800">
                                    <th className="py-3 pr-4">Service</th>
                                    <th className="py-3 pr-4">Route</th>
                                    <th className="py-3 pr-4">Status</th>
                                    <th className="py-3 pr-4">Duration</th>
                                    <th className="py-3 pr-4">Span ID</th>
                                    <th className="py-3 pr-4">Parent Span</th>
                                </tr>
                            </thead>

                            <tbody>
                                {spans.map((span) => {
                                    const error = isErrorSpan(span);

                                    return (
                                        <tr
                                            key={span.id}
                                            className="border-b border-gray-100 dark:border-gray-800 text-gray-700 dark:text-gray-300"
                                        >
                                            <td className="py-3 pr-4 font-medium">
                                                {span.service_name}
                                            </td>

                                            <td className="py-3 pr-4">
                                                {span.method || "-"} {span.route_path || "-"}
                                            </td>

                                            <td className="py-3 pr-4">
                                                <span
                                                    className={
                                                        error
                                                            ? "px-2 py-1 rounded-full text-xs bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300"
                                                            : "px-2 py-1 rounded-full text-xs bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300"
                                                    }
                                                >
                                                    {span.status_code || "-"}
                                                </span>
                                            </td>

                                            <td className="py-3 pr-4">
                                                {span.duration_ms || 0} ms
                                            </td>

                                            <td className="py-3 pr-4 max-w-xs truncate">
                                                {span.span_id}
                                            </td>

                                            <td className="py-3 pr-4 max-w-xs truncate">
                                                {span.parent_span_id || "-"}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}

export default TraceDetails;