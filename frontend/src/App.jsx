import { Routes, Route } from "react-router-dom";
import { useEffect, useState } from "react";
import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";
import Dashboard from "./pages/Dashboard";
import Traces from "./pages/Traces";
import TraceDetails from "./pages/TraceDetails";
import Logs from "./pages/Logs";
import Services from "./pages/Services";
import Incidents from "./pages/Incidents";
import IncidentDetails from "./pages/IncidentDetails";

function App() {
    const [theme, setTheme] = useState(() => {
        return localStorage.getItem("theme") || "dark";
    });

    useEffect(() => {
        document.documentElement.classList.toggle("dark", theme === "dark");
        localStorage.setItem("theme", theme);
    }, [theme]);

    return (
        <div className="min-h-screen bg-slate-50 text-slate-950 transition-colors duration-300 dark:bg-[#070b14] dark:text-slate-100">
            <div className="flex min-h-screen flex-col lg:flex-row">
                <Sidebar />

                <main className="min-w-0 flex-1 lg:ml-64">
                    <Topbar theme={theme} setTheme={setTheme} />

                    <div className="px-4 pb-8 pt-3 sm:px-6 lg:px-8">
                        <Routes>
                            <Route path="/" element={<Dashboard />} />
                            <Route path="/traces" element={<Traces />} />
                            <Route path="/traces/:traceId" element={<TraceDetails />} />
                            <Route path="/logs" element={<Logs />} />
                            <Route path="/services" element={<Services />} />
                            <Route path="/incidents" element={<Incidents />} />
                            <Route path="/incidents/:id" element={<IncidentDetails />} />
                        </Routes>
                    </div>
                </main>
            </div>
        </div>
    );
}

export default App;