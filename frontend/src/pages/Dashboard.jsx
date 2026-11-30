import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/api";
import StatCard from "../components/StatCard";
import TraceCard from "../components/TraceCard";
import DemoControls from "../components/DemoControls";

function Dashboard() {
    const [services, setServices] = useState([]);
    const [traces, setTraces] = useState([]);
    const [incidents, setIncidents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [lastUpdated, setLastUpdated] = useState(new Date());

    const healthyServices = services.length;

    const openIncidents = incidents.filter(
        i => i.status === "open"
    ).length;

    const totalLatency =
        traces.reduce(
            (sum, t) => sum + (t.total_latency_ms || 0),
            0
        );

    const averageLatency =
        traces.length === 0
            ? 0
            : Math.round(totalLatency / traces.length);

    const errorRate =
        traces.length === 0
            ? 0
            : Math.round((openIncidents / traces.length) * 100);

    async function loadDashboard() {
        try {
            await api.post("/incidents/detect");

            const serviceRes = await api.get("/services");
            const traceRes = await api.get("/traces");
            const incidentRes = await api.get("/incidents");

            setServices(Array.isArray(serviceRes.data)
                ? serviceRes.data
                : (serviceRes.data.services || [])
            );
            setTraces(Array.isArray(traceRes.data)
                ? traceRes.data
                : (traceRes.data.traces || [])
            );
            setIncidents(Array.isArray(incidentRes.data)
                ? incidentRes.data
                : (incidentRes.data.incidents || [])
            );
            setLastUpdated(new Date());
        } catch (err) {
            console.log(err.message);
        } finally {
            setTimeout(() => setLoading(false), 450);
        }
    }

    useEffect(() => {
        loadDashboard();

        const interval = setInterval(() => {
            loadDashboard();
        }, 10000);

        return () => clearInterval(interval);
    }, []);

    if (loading) {
        return (
            <div className="animate-pulse space-y-5">
                <div className="h-64 rounded-[2rem] bg-slate-200 dark:bg-slate-900"></div>
                <div className="grid gap-4 md:grid-cols-3">
                    <div className="h-32 rounded-3xl bg-slate-200 dark:bg-slate-900"></div>
                    <div className="h-32 rounded-3xl bg-slate-200 dark:bg-slate-900"></div>
                    <div className="h-32 rounded-3xl bg-slate-200 dark:bg-slate-900"></div>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <section className="relative overflow-hidden rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/70 sm:p-8">
                <div className="absolute -right-20 -top-20 h-56 w-56 rounded-full bg-cyan-500/20 blur-3xl"></div>
                <div className="absolute -bottom-24 -left-20 h-64 w-64 rounded-full bg-indigo-500/20 blur-3xl"></div>

                <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                    <div>
                        <p className="text-xs font-black uppercase tracking-[0.25em] text-cyan-500">
                            Live System Overview
                        </p>

                        <h2 className="mt-4 max-w-3xl text-4xl font-black tracking-tight sm:text-5xl">
                            Debug backend failures through traces, logs and incidents.
                        </h2>

                        <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-600 dark:text-slate-400 sm:text-base">
                            TracePilot tracks request journeys across microservices and turns failed traces into actionable incidents.
                        </p>
                    </div>

                    <div className="flex flex-col items-end gap-2">

                        <div className="w-fit rounded-full bg-emerald-500/10 px-4 py-2 text-sm font-black text-emerald-500">
                            ● System Online
                        </div>

                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            Last Updated: {lastUpdated.toLocaleTimeString()}
                        </p>

                    </div>
                </div>
            </section>

            <DemoControls onDone={loadDashboard} />

            <section className="grid gap-4 md:grid-cols-3 xl:grid-cols-6">

                <StatCard
                    title="Services"
                    value={healthyServices}
                    label="Online"
                />

                <StatCard
                    title="Traces"
                    value={traces.length}
                    label="Captured"
                />

                <StatCard
                    title="Incidents"
                    value={openIncidents}
                    label="Open"
                />

                <StatCard
                    title="Avg Latency"
                    value={`${averageLatency} ms`}
                    label="Response Time"
                />

                <StatCard
                    title="Error Rate"
                    value={`${errorRate}%`}
                    label="Failure Ratio"
                />

                <StatCard
                    title="RCA Engine"
                    value="Ready"
                    label="C++ Graph"
                />

            </section>

            <section className="grid gap-5 lg:grid-cols-3">

                <div className="rounded-[2rem] border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900/70">

                    <h3 className="font-black text-lg">
                        System Health
                    </h3>

                    <div className="mt-5 space-y-4">

                        <div className="flex justify-between">
                            <span>Services Online</span>
                            <span className="font-bold text-green-500">
                                {healthyServices}
                            </span>
                        </div>

                        <div className="flex justify-between">
                            <span>Open Incidents</span>
                            <span className="font-bold text-red-500">
                                {openIncidents}
                            </span>
                        </div>

                        <div className="flex justify-between">
                            <span>Average Latency</span>
                            <span className="font-bold text-cyan-500">
                                {averageLatency} ms
                            </span>
                        </div>

                        <div className="flex justify-between">
                            <span>Engine</span>
                            <span className="font-bold text-emerald-500">
                                Operational
                            </span>
                        </div>

                    </div>

                </div>

            </section>

            <section className="grid gap-5 xl:grid-cols-2">
                <div className="rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/70">
                    <div className="mb-5">
                        <h3 className="text-xl font-black tracking-tight">Open Incidents</h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            Failed traces converted into debugging cases
                        </p>
                    </div>

                    <div className="space-y-3">
                        {incidents.length === 0 ? (
                            <p className="rounded-2xl bg-slate-100 p-4 text-sm text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                                No incidents detected.
                            </p>
                        ) : (
                            incidents.slice(0, 4).map((incident) => (
                                <Link
                                    key={incident.id}
                                    to={`/incidents/${incident.id}`}
                                    className="block rounded-3xl border border-red-500/20 bg-red-50 p-4 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg dark:bg-red-950/20"
                                >
                                    <h4 className="font-black text-red-600 dark:text-red-400">
                                        {incident.title}
                                    </h4>

                                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                                        Root service: <b>{incident.suspected_root_service}</b>
                                    </p>

                                    <p className="mt-2 break-all font-mono text-xs text-slate-500">
                                        {incident.trace_id}
                                    </p>
                                </Link>
                            ))
                        )}
                    </div>
                </div>

                <div className="rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/70">
                    <div className="mb-5">
                        <h3 className="text-xl font-black tracking-tight">Recent Traces</h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            Latest request journeys captured from MySQL
                        </p>
                    </div>

                    <div className="space-y-3">
                        {traces.slice(0, 4).map((trace) => (
                            <TraceCard key={trace.trace_id} trace={trace} />
                        ))}
                    </div>
                </div>
            </section>
        </div>
    );
}

export default Dashboard;