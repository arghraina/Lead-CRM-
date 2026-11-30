import { useState } from "react";
import { Link } from "react-router-dom";
import {
    detectIncident,
    resetDemoModes,
    runDemoOrder,
    setDemoServiceMode
} from "../api/api";

const scenarios = {
    normal: {
        label: "Success flow",
        description: "All services normal. Order should complete successfully.",
        serviceName: null,
        mode: "normal",
        expectedRoot: "No root cause expected"
    },
    auth_config_error: {
        label: "Auth config error",
        description: "auth-service fails before order-service is called.",
        serviceName: "auth-service",
        mode: "config_error",
        expectedRoot: "auth-service"
    },
    order_config_error: {
        label: "Order config error",
        description: "order-service fails before calling payment/inventory.",
        serviceName: "order-service",
        mode: "config_error",
        expectedRoot: "order-service"
    },
    payment_config_error: {
        label: "Payment config error",
        description: "payment-service fails, order-service and api-gateway are affected.",
        serviceName: "payment-service",
        mode: "config_error",
        expectedRoot: "payment-service"
    },
    inventory_config_error: {
        label: "Inventory config error",
        description: "inventory-service fails, order-service and api-gateway are affected.",
        serviceName: "inventory-service",
        mode: "config_error",
        expectedRoot: "inventory-service"
    },
    payment_slow: {
        label: "Payment slow response",
        description: "payment-service responds slowly. Useful for upcoming latency RCA.",
        serviceName: "payment-service",
        mode: "slow",
        expectedRoot: "Latency case"
    },
    auth_fail: {
        label: "Auth generic failure",
        description: "auth-service returns generic internal failure.",
        serviceName: "auth-service",
        mode: "fail",
        expectedRoot: "auth-service"
    },
    order_fail: {
        label: "Order generic failure",
        description: "order-service returns generic internal failure.",
        serviceName: "order-service",
        mode: "fail",
        expectedRoot: "order-service"
    },
    payment_fail: {
        label: "Payment generic failure",
        description: "payment-service returns generic internal failure.",
        serviceName: "payment-service",
        mode: "fail",
        expectedRoot: "payment-service"
    },
    inventory_fail: {
        label: "Inventory generic failure",
        description: "inventory-service returns generic internal failure.",
        serviceName: "inventory-service",
        mode: "fail",
        expectedRoot: "inventory-service"
    }
};

function DemoControls({ onDone }) {
    const [selectedScenario, setSelectedScenario] = useState("normal");
    const [appliedScenario, setAppliedScenario] = useState("normal");

    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [lastTraceId, setLastTraceId] = useState("");
    const [lastIncidentId, setLastIncidentId] = useState(null);
    const [lastResponse, setLastResponse] = useState(null);

    function getErrorMessage(err) {
        if (typeof err.response?.data?.error === "string") {
            return err.response.data.error;
        }

        if (err.response?.data) {
            return JSON.stringify(err.response.data, null, 2);
        }

        return err.message || "Something went wrong";
    }

    async function applyScenario() {
        try {
            setLoading(true);
            setMessage("");
            setError("");
            setLastResponse(null);
            setLastTraceId("");
            setLastIncidentId(null);

            const scenario = scenarios[selectedScenario];

            const resetRes = await resetDemoModes();

            if (scenario.serviceName) {
                const modeRes = await setDemoServiceMode(scenario.serviceName, scenario.mode);

                setLastResponse({
                    reset: resetRes.data,
                    modeUpdate: modeRes.data
                });
            } else {
                setLastResponse({
                    reset: resetRes.data
                });
            }

            setAppliedScenario(selectedScenario);

            setMessage(`Scenario applied: ${scenario.label}`);
            onDone?.();
        } catch (err) {
            console.log(err);
            setError(getErrorMessage(err));

            if (err.response?.data) {
                setLastResponse(err.response.data);
            }
        } finally {
            setLoading(false);
        }
    }

    async function resetAll() {
        try {
            setLoading(true);
            setMessage("");
            setError("");
            setLastResponse(null);
            setLastTraceId("");
            setLastIncidentId(null);

            const res = await resetDemoModes();

            setSelectedScenario("normal");
            setAppliedScenario("normal");
            setLastResponse(res.data);

            setMessage("All demo services reset to normal mode");
            onDone?.();
        } catch (err) {
            console.log(err);
            setError(getErrorMessage(err));

            if (err.response?.data) {
                setLastResponse(err.response.data);
            }
        } finally {
            setLoading(false);
        }
    }

    async function handleRunOrder() {
        try {
            setLoading(true);
            setMessage("");
            setError("");
            setLastResponse(null);
            setLastTraceId("");

            const res = await runDemoOrder();

            setLastResponse(res.data);

            if (res.data.traceId) {
                setLastTraceId(res.data.traceId);
            }

            setMessage("Demo order completed successfully");
            onDone?.();
        } catch (err) {
            console.log(err);

            setError(getErrorMessage(err));

            if (err.response?.data) {
                setLastResponse(err.response.data);

                if (err.response.data.traceId) {
                    setLastTraceId(err.response.data.traceId);
                }
            }
        } finally {
            setLoading(false);
        }
    }

    async function handleDetectIncident() {
        try {
            setLoading(true);
            setMessage("");
            setError("");
            setLastResponse(null);

            const res = await detectIncident();

            setLastResponse(res.data);

            if (res.data.incident?.id) {
                setLastIncidentId(res.data.incident.id);
            }

            setMessage(res.data.message || "Incident detection completed");
            onDone?.();
        } catch (err) {
            console.log(err);
            setError(getErrorMessage(err));

            if (err.response?.data) {
                setLastResponse(err.response.data);
            }
        } finally {
            setLoading(false);
        }
    }

    const scenario = scenarios[selectedScenario];
    const activeScenario = scenarios[appliedScenario];

    return (
        <div className="rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-5 space-y-5">
            <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                    Demo Control Panel
                </h2>

                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    Simulate different root causes across demo microservices and verify TracePilot RCA.
                </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Failure Scenario
                    </label>

                    <select
                        value={selectedScenario}
                        onChange={(e) => setSelectedScenario(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-white dark:bg-gray-950 border border-gray-300 dark:border-gray-700 text-gray-900 dark:text-white"
                    >
                        <option value="normal">Success flow</option>

                        <option value="auth_config_error">auth-service config_error</option>
                        <option value="order_config_error">order-service config_error</option>
                        <option value="payment_config_error">payment-service config_error</option>
                        <option value="inventory_config_error">inventory-service config_error</option>

                        <option value="payment_slow">payment-service slow</option>

                        <option value="auth_fail">auth-service fail</option>
                        <option value="order_fail">order-service fail</option>
                        <option value="payment_fail">payment-service fail</option>
                        <option value="inventory_fail">inventory-service fail</option>
                    </select>

                    <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                        {scenario.description}
                    </p>
                </div>

                <div className="rounded-lg bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 p-4">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                        Active Scenario
                    </p>

                    <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                        {activeScenario.label}
                    </p>

                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        Expected root: {activeScenario.expectedRoot}
                    </p>
                </div>
            </div>

            <div className="flex flex-wrap gap-3">
                <button
                    onClick={applyScenario}
                    disabled={loading}
                    className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-700 disabled:opacity-60"
                >
                    Apply Scenario
                </button>

                <button
                    onClick={resetAll}
                    disabled={loading}
                    className="px-4 py-2 rounded-lg bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-200 text-sm hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-60"
                >
                    Reset All Normal
                </button>

                <button
                    onClick={handleRunOrder}
                    disabled={loading}
                    className="px-4 py-2 rounded-lg bg-green-600 text-white text-sm hover:bg-green-700 disabled:opacity-60"
                >
                    Run Demo Order
                </button>

                <button
                    onClick={handleDetectIncident}
                    disabled={loading}
                    className="px-4 py-2 rounded-lg bg-orange-600 text-white text-sm hover:bg-orange-700 disabled:opacity-60"
                >
                    Detect Latest Incident
                </button>
            </div>

            {loading && (
                <div className="p-3 rounded-lg bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300 text-sm">
                    Running demo action...
                </div>
            )}

            {message && (
                <div className="p-3 rounded-lg bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 text-sm">
                    {message}
                </div>
            )}

            {error && (
                <div className="p-3 rounded-lg bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300 text-sm whitespace-pre-wrap">
                    {error}
                </div>
            )}

            {(lastTraceId || lastIncidentId) && (
                <div className="flex flex-wrap gap-3">
                    {lastTraceId && (
                        <Link
                            to={`/traces/${lastTraceId}`}
                            className="px-4 py-2 rounded-lg bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-200 text-sm hover:bg-gray-200 dark:hover:bg-gray-700"
                        >
                            Open Latest Trace
                        </Link>
                    )}

                    {lastIncidentId && (
                        <Link
                            to={`/incidents/${lastIncidentId}`}
                            className="px-4 py-2 rounded-lg bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-200 text-sm hover:bg-gray-200 dark:hover:bg-gray-700"
                        >
                            Open Latest Incident
                        </Link>
                    )}
                </div>
            )}

            {lastResponse && (
                <div className="rounded-lg bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 p-4">
                    <p className="text-sm font-medium text-gray-900 dark:text-white mb-2">
                        Last Response
                    </p>

                    <pre className="text-xs text-gray-700 dark:text-gray-300 overflow-x-auto whitespace-pre-wrap">
                        {JSON.stringify(lastResponse, null, 2)}
                    </pre>
                </div>
            )}

            <div className="rounded-lg bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 p-4">
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                    Recommended Flow
                </p>

                <div className="mt-3 text-sm text-gray-600 dark:text-gray-300 space-y-1">
                    <p>1. Choose one failure scenario.</p>
                    <p>2. Click Apply Scenario.</p>
                    <p>3. Click Run Demo Order.</p>
                    <p>4. For failure scenarios, click Detect Latest Incident.</p>
                    <p>5. Open incident and run C++ RCA.</p>
                </div>
            </div>
        </div>
    );
}

export default DemoControls;