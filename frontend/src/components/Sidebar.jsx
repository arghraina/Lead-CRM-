import { NavLink } from "react-router-dom";

const links = [
    { path: "/", label: "Dashboard" },
    { path: "/incidents", label: "Incidents" },
    { path: "/traces", label: "Traces" },
    { path: "/logs", label: "Logs" },
    { path: "/services", label: "Services" }
];

function Sidebar() {
    return (
        <aside className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/80 px-4 py-4 backdrop-blur-xl transition-colors duration-300 dark:border-slate-800 dark:bg-slate-950/80 lg:fixed lg:left-0 lg:h-screen lg:w-64 lg:border-b-0 lg:border-r lg:px-5 lg:py-6">
            <div className="mb-4 flex items-center gap-3 lg:mb-8">
                <div className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-indigo-500 to-cyan-400 font-black text-white shadow-lg shadow-indigo-500/25">
                    T
                </div>

                <div>
                    <h2 className="text-lg font-black tracking-tight">TracePilot</h2>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        Dev RCA Platform
                    </p>
                </div>
            </div>

            <nav className="flex gap-2 overflow-x-auto lg:flex-col lg:overflow-visible">
                {links.map((link) => (
                    <NavLink
                        key={link.path}
                        to={link.path}
                        className={({ isActive }) =>
                            `whitespace-nowrap rounded-2xl px-4 py-3 text-sm font-semibold transition-all duration-200 ${
                                isActive
                                    ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-300"
                                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-white"
                            }`
                        }
                    >
                        {link.label}
                    </NavLink>
                ))}
            </nav>
        </aside>
    );
}

export default Sidebar;