import { useEffect, useState } from "react";
import api from "../api/api";

function Logs() {
    const [logs, setLogs] = useState([]);

    useEffect(() => {
        async function loadLogs() {
            try {
                const res = await api.get("/logs");
                setLogs(res.data || []);
            } catch (err) {
                console.log(err.message);
            }
        }

        loadLogs();
    }, []);

    return (
        <div className="space-y-5">
            <div>
                <h2 className="text-3xl font-black tracking-tight">Error Logs</h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Failure records captured from service requests.
                </p>
            </div>

            <div className="space-y-3">
                {logs.length === 0 ? (
                    <div className="rounded-3xl border border-slate-200 bg-white p-5 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400">
                        No error logs found.
                    </div>
                ) : (
                    logs.map((log) => (
                        <div
                            key={log.id}
                            className="rounded-3xl border border-red-200 bg-red-50 p-4 shadow-sm dark:border-red-900/60 dark:bg-red-950/20"
                        >
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                <p className="font-bold text-red-600 dark:text-red-400">
                                    {log.service_name}
                                </p>
                                <span className="w-fit rounded-full bg-red-500/10 px-3 py-1 text-xs font-black text-red-500">
                                    {log.status_code}
                                </span>
                            </div>

                            <p className="mt-3 text-sm text-slate-700 dark:text-slate-300">
                                {log.message}
                            </p>

                            <p className="mt-2 break-all font-mono text-xs text-slate-500">
                                {log.trace_id}
                            </p>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}

export default Logs;