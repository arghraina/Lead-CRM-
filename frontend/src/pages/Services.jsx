import { useEffect, useState } from "react";
import { getServices, getDependencies } from "../api/api";

function Services() {
    const [services, setServices] = useState([]);
    const [dependencies, setDependencies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    async function loadData() {
        try {
            setLoading(true);
            setError("");

            const [servicesRes, dependenciesRes] = await Promise.all([
                getServices(),
                getDependencies()
            ]);

            setServices(servicesRes.data);
            setDependencies(dependenciesRes.data);
        } catch (err) {
            setError("Failed to load service graph");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadData();
    }, []);

    function isRecentlySeen(lastSeenAt) {
        if (!lastSeenAt) return false;

        const lastSeen = new Date(lastSeenAt).getTime();
        const now = Date.now();

        return now - lastSeen < 5 * 60 * 1000;
    }

    if (loading) {
        return (
            <div className="p-6">
                <p className="text-gray-500 dark:text-gray-300">
                    Loading service dependency graph...
                </p>
            </div>
        );
    }

    return (
        <div className="p-6 space-y-6">
            <div className="flex items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                        Services
                    </h1>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        Runtime service registry and dependency graph discovered from traffic.
                    </p>
                </div>

                <button
                    onClick={loadData}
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

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-xl p-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        Registered Services
                    </p>
                    <p className="text-3xl font-bold text-gray-900 dark:text-white">
                        {services.length}
                    </p>
                </div>

                <div className="rounded-xl p-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        Discovered Dependencies
                    </p>
                    <p className="text-3xl font-bold text-gray-900 dark:text-white">
                        {dependencies.length}
                    </p>
                </div>

                <div className="rounded-xl p-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        Recently Active
                    </p>
                    <p className="text-3xl font-bold text-gray-900 dark:text-white">
                        {services.filter(service => isRecentlySeen(service.last_seen_at)).length}
                    </p>
                </div>
            </div>

            <div className="rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-5">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                    Runtime Dependency Graph
                </h2>

                {dependencies.length === 0 ? (
                    <div className="text-gray-500 dark:text-gray-400 text-sm">
                        No dependencies discovered yet. Run a demo order once to generate service traffic.
                    </div>
                ) : (
                    <div className="space-y-3">
                        {dependencies.map((dep) => (
                            <div
                                key={dep.id}
                                className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 p-4 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700"
                            >
                                <div className="flex items-center gap-3 flex-wrap">
                                    <span className="px-3 py-2 rounded-lg bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 font-medium">
                                        {dep.from_service}
                                    </span>

                                    <span className="text-gray-400">
                                        →
                                    </span>

                                    <span className="px-3 py-2 rounded-lg bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300 font-medium">
                                        {dep.to_service}
                                    </span>
                                </div>

                                <div className="text-sm text-gray-500 dark:text-gray-400">
                                    {dep.dependency_type} · {dep.call_count} calls
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <div className="rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-5">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                    Service Registry
                </h2>

                {services.length === 0 ? (
                    <div className="text-gray-500 dark:text-gray-400 text-sm">
                        No services registered yet.
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                        {services.map((service) => (
                            <div
                                key={service.id}
                                className="p-4 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700"
                            >
                                <div className="flex items-center justify-between gap-3">
                                    <h3 className="font-semibold text-gray-900 dark:text-white">
                                        {service.service_name}
                                    </h3>

                                    <span
                                        className={
                                            isRecentlySeen(service.last_seen_at)
                                                ? "text-xs px-2 py-1 rounded-full bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300"
                                                : "text-xs px-2 py-1 rounded-full bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-300"
                                        }
                                    >
                                        {isRecentlySeen(service.last_seen_at) ? "active" : "idle"}
                                    </span>
                                </div>

                                <div className="mt-3 space-y-1 text-sm text-gray-500 dark:text-gray-400">
                                    <p>Type: {service.service_type || "backend"}</p>
                                    <p>Port: {service.port || "unknown"}</p>
                                    <p>Outgoing: {service.outgoing_dependencies}</p>
                                    <p>Incoming: {service.incoming_dependencies}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

export default Services;