import ThemeToggle from "./ThemeToggle";

function Topbar({ theme, setTheme }) {
    return (
        <header className="border-b border-slate-200/70 bg-slate-50/80 px-4 py-4 backdrop-blur-xl transition-colors duration-300 dark:border-slate-800 dark:bg-[#070b14]/80 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                <div>
                    <p className="text-xs font-bold uppercase tracking-[0.25em] text-cyan-500">
                        TracePilot Command Center
                    </p>
                    <h1 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">
                        Microservice Incident Dashboard
                    </h1>
                </div>

                <ThemeToggle theme={theme} setTheme={setTheme} />
            </div>
        </header>
    );
}

export default Topbar;