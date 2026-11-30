import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { analyzeIncident, getIncidentDetails } from "../api/api";

function IncidentDetails() {
    const { id } = useParams();

    const [incident, setIncident] = useState(null);
    const [rcaReport, setRcaReport] = useState(null);
    const [loading, setLoading] = useState(true);
    const [analyzing, setAnalyzing] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    async function loadIncident() {
        try {
            setLoading(true);
            setError("");

            const res = await getIncidentDetails(id);

            setIncident(res.data.incident || null);
            setRcaReport(res.data.rcaReport || null);
        } catch (err) {
            console.log(err);
            setError("Failed to load incident details");
        } finally {
            setLoading(false);
        }
    }

    async function handleAnalyze() {
        try {
            setAnalyzing(true);
            setError("");
            setMessage("");

            const res = await analyzeIncident(id);

            setMessage(res.data.message || "RCA analysis completed");

            await loadIncident();
        } catch (err) {
            console.log(err);
            setError(err.response?.data?.error || "Failed to run RCA analysis");
        } finally {
            setAnalyzing(false);
        }
    }

    useEffect(() => {
        loadIncident();
    }, [id]);

    function formatDate(value) {
        if (!value) return "-";
        return new Date(value).toLocaleString();
    }

    function parseList(value) {
        if (!value) return [];

        if (Array.isArray(value)) {
            return value;
        }

        try {
            return JSON.parse(value);
        } catch {
            return [];
        }
    }

    function getSeverityClass(severity) {
        if (severity === "critical") {
            return "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300";
        }

        if (severity === "high") {
            return "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300";
        }

        if (severity === "medium") {
            return "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300";
        }

        return "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300";
    }

    function getStatusClass(status) {
        if (status === "analyzed") {
            return "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300";
        }

        if (status === "open") {
            return "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300";
        }

        return "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300";
    }

    function getConfidenceClass(score) {
        const value = Number(score || 0);

        if (value >= 85) {
            return "text-green-600 dark:text-green-300";
        }

        if (value >= 60) {
            return "text-yellow-600 dark:text-yellow-300";
        }

        return "text-red-600 dark:text-red-300";
    }

    if (loading) {
        return (
            <div className="p-6">
                <p className="text-gray-500 dark:text-gray-300">
                    Loading incident details...
                </p>
            </div>
        );
    }

    if (!incident) {
        return (
            <div className="p-6">
                <p className="text-red-600 dark:text-red-300">
                    Incident not found.
                </p>
            </div>
        );
    }

    const affectedServices = parseList(rcaReport?.affected_services);
    const evidence = parseList(rcaReport?.evidence);

    return (
        <div className="p-6 space-y-6">
            <div className="flex items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                        Incident Details
                    </h1>

                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        Incident #{incident.id}
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        onClick={loadIncident}
                        className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200 text-sm hover:bg-gray-100 dark:hover:bg-gray-800"
                    >
                        Refresh
                    </button>

                    <button
                        onClick={handleAnalyze}
                        disabled={analyzing}
                        className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-700 disabled:opacity-60"
                    >
                        {analyzing ? "Analyzing..." : "Run C++ RCA"}
                    </button>
                </div>
            </div>

            {message && (
                <div className="p-4 rounded-lg bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                    {message}
                </div>
            )}

            {error && (
                <div className="p-4 rounded-lg bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300">
                    {error}
                </div>
            )}

            <div className="rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-5">
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                    <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                                {incident.title}
                            </h2>

                            <span className={`text-xs px-2 py-1 rounded-full ${getSeverityClass(incident.severity)}`}>
                                {incident.severity || "unknown"}
                            </span>

                            <span className={`text-xs px-2 py-1 rounded-full ${getStatusClass(incident.status)}`}>
                                {incident.status || "open"}
                            </span>
                        </div>

                        <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">
                            {incident.description || "No description available."}
                        </p>

                        <p className="mt-3 text-sm text-gray-500 dark:text-gray-400 break-all">
                            Trace ID: {incident.trace_id || "-"}
                        </p>
                    </div>

                    <div className="text-sm text-gray-500 dark:text-gray-400 whitespace-nowrap">
                        Created: {formatDate(incident.created_at)}
                    </div>
                </div>

                {incident.trace_id && (
                    <div className="mt-5">
                        <Link
                            to={`/traces/${incident.trace_id}`}
                            className="inline-flex px-4 py-2 rounded-lg bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-200 text-sm hover:bg-gray-200 dark:hover:bg-gray-700"
                        >
                            Open Related Trace
                        </Link>
                    </div>
                )}
            </div>

            {!rcaReport ? (
                <div className="rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-5">
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                        C++ Graph RCA Report
                    </h2>

                    <p className="mt-2 text-gray-500 dark:text-gray-400">
                        No RCA report generated yet. Click Run C++ RCA to analyze the failed trace using dependency graph and logs.
                    </p>
                </div>
            ) : (
                <>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="rounded-xl p-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                Root Service
                            </p>

                            <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                                {rcaReport.root_service_name}
                            </p>
                        </div>

                        <div className="rounded-xl p-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                Confidence
                            </p>

                            <p className={`mt-2 text-2xl font-bold ${getConfidenceClass(rcaReport.confidence_score)}`}>
                                {rcaReport.confidence_score}%
                            </p>
                        </div>

                        <div className="rounded-xl p-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                Affected Services
                            </p>

                            <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                                {affectedServices.length}
                            </p>
                        </div>
                    </div>

                    <div className="rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-5">
                        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                            C++ Graph RCA Report
                        </h2>

                        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                            Generated by TracePilot RCA engine using failed spans, error logs, and reverse dependency graph BFS.
                        </p>

                        <div className="mt-6 space-y-6">
                            <div>
                                <h3 className="font-semibold text-gray-900 dark:text-white">
                                    Root Cause
                                </h3>

                                <div className="mt-3 p-4 rounded-lg bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-300 border border-red-200 dark:border-red-900/40">
                                    {rcaReport.root_service_name}
                                </div>
                            </div>

                            <div>
                                <h3 className="font-semibold text-gray-900 dark:text-white">
                                    Affected Upstream Services
                                </h3>

                                {affectedServices.length === 0 ? (
                                    <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
                                        No affected upstream services found.
                                    </p>
                                ) : (
                                    <div className="mt-3 flex flex-wrap gap-2">
                                        {affectedServices.map((service) => (
                                            <span
                                                key={service}
                                                className="px-3 py-2 rounded-lg bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300 text-sm"
                                            >
                                                {service}
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div>
                                <h3 className="font-semibold text-gray-900 dark:text-white">
                                    Evidence
                                </h3>

                                {evidence.length === 0 ? (
                                    <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
                                        No evidence available.
                                    </p>
                                ) : (
                                    <div className="mt-3 space-y-3">
                                        {evidence.map((item, index) => (
                                            <div
                                                key={index}
                                                className="p-4 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm text-gray-700 dark:text-gray-300"
                                            >
                                                {item}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div>
                                <h3 className="font-semibold text-gray-900 dark:text-white">
                                    Suggested Fix
                                </h3>

                                <div className="mt-3 p-4 rounded-lg bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-300 border border-green-200 dark:border-green-900/40">
                                    {rcaReport.suggested_fix || "No suggested fix available."}
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}

export default IncidentDetails;