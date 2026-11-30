import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { detectIncident, getIncidents } from "../api/api";

function Incidents() {
    const [incidents, setIncidents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [detecting, setDetecting] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    async function loadIncidents() {
        try {
            setLoading(true);
            setError("");

            const res = await getIncidents();
            setIncidents(res.data || []);
        } catch (err) {
            console.log(err);
            setError("Failed to load incidents");
        } finally {
            setLoading(false);
        }
    }

    async function handleDetectIncident() {
        try {
            setDetecting(true);
            setError("");
            setMessage("");

            const res = await detectIncident();

            if (res.data.incident) {
                setMessage(res.data.message || "Incident detected");
            } else {
                setMessage(res.data.message || "No failed spans found");
            }

            await loadIncidents();
        } catch (err) {
            console.log(err);
            setError("Failed to detect incident");
        } finally {
            setDetecting(false);
        }
    }

    useEffect(() => {
        loadIncidents();
    }, []);

    function formatDate(value) {
        if (!value) return "-";
        return new Date(value).toLocaleString();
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

    if (loading) {
        return (
            <div className="p-6">
                <p className="text-gray-500 dark:text-gray-300">
                    Loading incidents...
                </p>
            </div>
        );
    }

    return (
        <div className="p-6 space-y-6">
            <div className="flex items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                        Incidents
                    </h1>

                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        Failed traces detected from runtime telemetry.
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        onClick={loadIncidents}
                        className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200 text-sm hover:bg-gray-100 dark:hover:bg-gray-800"
                    >
                        Refresh
                    </button>

                    <button
                        onClick={handleDetectIncident}
                        disabled={detecting}
                        className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-700 disabled:opacity-60"
                    >
                        {detecting ? "Detecting..." : "Detect Latest Incident"}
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

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-xl p-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        Total Incidents
                    </p>
                    <p className="text-3xl font-bold text-gray-900 dark:text-white">
                        {incidents.length}
                    </p>
                </div>

                <div className="rounded-xl p-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        Open
                    </p>
                    <p className="text-3xl font-bold text-gray-900 dark:text-white">
                        {incidents.filter((incident) => incident.status === "open").length}
                    </p>
                </div>

                <div className="rounded-xl p-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        Analyzed
                    </p>
                    <p className="text-3xl font-bold text-gray-900 dark:text-white">
                        {incidents.filter((incident) => incident.status === "analyzed").length}
                    </p>
                </div>
            </div>

            {incidents.length === 0 ? (
                <div className="rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-5">
                    <p className="text-gray-500 dark:text-gray-400">
                        No incidents yet. Create a failed request, then click Detect Latest Incident.
                    </p>
                </div>
            ) : (
                <div className="space-y-4">
                    {incidents.map((incident) => (
                        <Link
                            key={incident.id}
                            to={`/incidents/${incident.id}`}
                            className="block rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-5 hover:border-blue-500 dark:hover:border-blue-500 transition"
                        >
                            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <h2 className="font-semibold text-gray-900 dark:text-white">
                                            {incident.title}
                                        </h2>

                                        <span className={`text-xs px-2 py-1 rounded-full ${getSeverityClass(incident.severity)}`}>
                                            {incident.severity || "unknown"}
                                        </span>

                                        <span className={`text-xs px-2 py-1 rounded-full ${getStatusClass(incident.status)}`}>
                                            {incident.status || "open"}
                                        </span>
                                    </div>

                                    <p className="mt-2 text-sm text-gray-500 dark:text-gray-400 break-all">
                                        Trace: {incident.trace_id || "-"}
                                    </p>

                                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                                        Root service: {incident.root_service_name || "Not analyzed yet"}
                                    </p>
                                </div>

                                <div className="text-sm text-gray-500 dark:text-gray-400 whitespace-nowrap">
                                    {formatDate(incident.created_at)}
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
}

export default Incidents;