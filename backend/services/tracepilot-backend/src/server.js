const express = require("express");
const cors = require("cors");
const axios = require("axios");
const path = require("path");
const { spawn } = require("child_process");

require("dotenv").config({ path: path.join(__dirname, "../../../.env") });

const db = require("../../../shared/db");

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.TRACEPILOT_BACKEND_PORT || 7000;

const DEMO_SERVICES = {
    "auth-service": "http://localhost:5001",
    "order-service": "http://localhost:5002",
    "payment-service": "http://localhost:5003",
    "inventory-service": "http://localhost:5004"
};

function normalizeServiceName(name) {
    if (!name) return null;
    return String(name).trim();
}

function cleanForEngine(value) {
    if (!value) return "";

    return String(value)
        .replace(/\n/g, " ")
        .replace(/\r/g, " ")
        .replace(/\|/g, "/")
        .trim();
}

function parseJsonField(value, fallback) {
    try {
        if (!value) return fallback;
        if (typeof value === "object") return value;
        return JSON.parse(value);
    } catch {
        return fallback;
    }
}

async function getOrCreateService(serviceName, serviceType = "backend", port = null, baseUrl = null) {
    serviceName = normalizeServiceName(serviceName);

    if (!serviceName) {
        throw new Error("serviceName is required");
    }

    await db.query(
        `
        INSERT INTO services (service_name, service_type, port, base_url, last_seen_at)
        VALUES (?, ?, ?, ?, NOW())
        ON DUPLICATE KEY UPDATE
            service_type = VALUES(service_type),
            port = COALESCE(VALUES(port), port),
            base_url = COALESCE(VALUES(base_url), base_url),
            last_seen_at = NOW(),
            updated_at = NOW()
        `,
        [serviceName, serviceType, port, baseUrl]
    );

    const [rows] = await db.query(
        `SELECT id FROM services WHERE service_name = ?`,
        [serviceName]
    );

    return rows[0].id;
}

async function callDemoServiceMode(serviceName, mode) {
    const targetBaseUrl = DEMO_SERVICES[serviceName];

    if (!targetBaseUrl) {
        return {
            ok: false,
            serviceName,
            mode,
            error: "Invalid demo service name",
            allowedServices: Object.keys(DEMO_SERVICES)
        };
    }

    const targetUrl = `${targetBaseUrl}/mode`;

    try {
        const response = await axios.post(
            targetUrl,
            { mode },
            {
                timeout: 3000,
                validateStatus: () => true
            }
        );

        if (response.status < 200 || response.status >= 300) {
            return {
                ok: false,
                serviceName,
                mode,
                targetUrl,
                statusCode: response.status,
                response: response.data
            };
        }

        return {
            ok: true,
            serviceName,
            mode,
            targetUrl,
            statusCode: response.status,
            response: response.data
        };
    } catch (err) {
        return {
            ok: false,
            serviceName,
            mode,
            targetUrl,
            error: err.message,
            code: err.code || null
        };
    }
}

async function runRcaEngine(inputText) {
    return new Promise((resolve, reject) => {
        const exePath = path.join(__dirname, "../../../rca-engine/rca_engine.exe");

        const child = spawn(exePath, [], { windowsHide: true });

        let output = "";
        let errorOutput = "";

        child.stdout.on("data", (data) => {
            output += data.toString();
        });

        child.stderr.on("data", (data) => {
            errorOutput += data.toString();
        });

        child.on("error", (err) => {
            reject(err);
        });

        child.on("close", (code) => {
            if (code !== 0) {
                reject(new Error(errorOutput || "RCA engine failed"));
                return;
            }

            try {
                resolve(JSON.parse(output));
            } catch {
                reject(new Error("Invalid JSON returned by RCA engine: " + output));
            }
        });

        child.stdin.write(inputText);
        child.stdin.end();
    });
}

app.get("/health", (req, res) => {
    res.json({
        status: "ok",
        service: "tracepilot-backend"
    });
});

app.get("/health/db", async (req, res) => {
    try {
        await db.query("SELECT 1");

        res.json({
            status: "ok",
            database: "connected"
        });
    } catch (err) {
        res.status(500).json({
            status: "error",
            message: err.message
        });
    }
});

app.post("/ingest/service", async (req, res) => {
    try {
        const serviceName = normalizeServiceName(req.body.serviceName || req.body.service_name);
        const serviceType = req.body.serviceType || req.body.service_type || "backend";
        const port = req.body.port || null;
        const baseUrl = req.body.baseUrl || req.body.base_url || null;

        if (!serviceName) {
            return res.status(400).json({
                error: "serviceName is required"
            });
        }

        const serviceId = await getOrCreateService(serviceName, serviceType, port, baseUrl);

        res.json({
            message: "service ingested",
            serviceId,
            serviceName
        });
    } catch (err) {
        res.status(500).json({
            error: err.message
        });
    }
});

app.post("/ingest/dependency", async (req, res) => {
    try {
        const fromService = normalizeServiceName(req.body.fromService || req.body.from_service);
        const toService = normalizeServiceName(req.body.toService || req.body.to_service);
        const dependencyType = req.body.dependencyType || req.body.dependency_type || "HTTP";

        if (!fromService || !toService) {
            return res.status(400).json({
                error: "fromService and toService are required"
            });
        }

        const fromServiceId = await getOrCreateService(fromService);
        const toServiceId = await getOrCreateService(toService);

        await db.query(
            `
            INSERT INTO service_dependencies
                (from_service_id, to_service_id, dependency_type, call_count, last_seen_at)
            VALUES (?, ?, ?, 1, NOW())
            ON DUPLICATE KEY UPDATE
                call_count = call_count + 1,
                last_seen_at = NOW()
            `,
            [fromServiceId, toServiceId, dependencyType]
        );

        res.json({
            message: "dependency ingested",
            fromService,
            toService,
            dependencyType
        });
    } catch (err) {
        res.status(500).json({
            error: err.message
        });
    }
});

app.post("/ingest/span", async (req, res) => {
    try {
        const {
            traceId,
            spanId,
            parentSpanId,
            serviceName,
            method,
            routePath,
            statusCode,
            durationMs,
            isError,
            errorMessage,
            startedAt,
            endedAt
        } = req.body;

        if (!traceId || !spanId || !serviceName) {
            return res.status(400).json({
                error: "traceId, spanId and serviceName are required"
            });
        }

        const serviceId = await getOrCreateService(serviceName);

        await db.query(
            `
            INSERT INTO trace_spans
                (
                    trace_id,
                    span_id,
                    parent_span_id,
                    service_id,
                    service_name,
                    method,
                    route_path,
                    status_code,
                    duration_ms,
                    is_error,
                    error_message,
                    started_at,
                    ended_at
                )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
                parent_span_id = VALUES(parent_span_id),
                status_code = VALUES(status_code),
                duration_ms = VALUES(duration_ms),
                is_error = VALUES(is_error),
                error_message = VALUES(error_message),
                ended_at = VALUES(ended_at)
            `,
            [
                traceId,
                spanId,
                parentSpanId || null,
                serviceId,
                serviceName,
                method || null,
                routePath || null,
                statusCode || null,
                durationMs || null,
                isError ? 1 : 0,
                errorMessage || null,
                startedAt || null,
                endedAt || null
            ]
        );

        res.json({
            message: "span ingested"
        });
    } catch (err) {
        res.status(500).json({
            error: err.message
        });
    }
});

app.post("/ingest/log", async (req, res) => {
    try {
        const {
            traceId,
            serviceName,
            level,
            message,
            metadata
        } = req.body;

        if (!serviceName || !message) {
            return res.status(400).json({
                error: "serviceName and message are required"
            });
        }

        const serviceId = await getOrCreateService(serviceName);

        await db.query(
            `
            INSERT INTO error_logs
                (trace_id, service_id, service_name, level, message, metadata)
            VALUES (?, ?, ?, ?, ?, ?)
            `,
            [
                traceId || null,
                serviceId,
                serviceName,
                level || "error",
                message,
                metadata ? JSON.stringify(metadata) : null
            ]
        );

        res.json({
            message: "log ingested"
        });
    } catch (err) {
        res.status(500).json({
            error: err.message
        });
    }
});

app.get("/services", async (req, res) => {
    try {
        const [rows] = await db.query(
            `
            SELECT
                s.id,
                s.service_name,
                s.service_type,
                s.port,
                s.base_url,
                s.last_seen_at,
                s.created_at,
                COUNT(DISTINCT d1.id) AS outgoing_dependencies,
                COUNT(DISTINCT d2.id) AS incoming_dependencies
            FROM services s
            LEFT JOIN service_dependencies d1 ON d1.from_service_id = s.id
            LEFT JOIN service_dependencies d2 ON d2.to_service_id = s.id
            GROUP BY s.id
            ORDER BY s.service_name
            `
        );

        res.json(rows);
    } catch (err) {
        res.status(500).json({
            error: err.message
        });
    }
});

app.get("/dependencies", async (req, res) => {
    try {
        const [rows] = await db.query(
            `
            SELECT
                d.id,
                from_s.service_name AS from_service,
                to_s.service_name AS to_service,
                d.dependency_type,
                d.call_count,
                d.last_seen_at,
                d.created_at
            FROM service_dependencies d
            JOIN services from_s ON from_s.id = d.from_service_id
            JOIN services to_s ON to_s.id = d.to_service_id
            ORDER BY d.last_seen_at DESC
            `
        );

        res.json(rows);
    } catch (err) {
        res.status(500).json({
            error: err.message
        });
    }
});

app.get("/traces", async (req, res) => {
    try {
        const [rows] = await db.query(
            `
            SELECT
                trace_id,
                MIN(started_at) AS started_at,
                MAX(ended_at) AS ended_at,
                COUNT(*) AS total_spans,
                SUM(is_error) AS error_count,
                MAX(duration_ms) AS max_duration_ms
            FROM trace_spans
            GROUP BY trace_id
            ORDER BY ended_at DESC
            LIMIT 100
            `
        );

        res.json(rows);
    } catch (err) {
        res.status(500).json({
            error: err.message
        });
    }
});

app.get("/traces/:traceId", async (req, res) => {
    try {
        const [rows] = await db.query(
            `
            SELECT *
            FROM trace_spans
            WHERE trace_id = ?
            ORDER BY started_at ASC
            `,
            [req.params.traceId]
        );

        res.json(rows);
    } catch (err) {
        res.status(500).json({
            error: err.message
        });
    }
});

app.delete("/traces/:traceId", async (req, res) => {
    const traceId = req.params.traceId;

    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const [incidentRows] = await connection.query(
            `
            SELECT id
            FROM incidents
            WHERE trace_id = ?
            `,
            [traceId]
        );

        if (incidentRows.length > 0) {
            await connection.query(
                `
                DELETE FROM root_cause_reports
                WHERE incident_id IN (?)
                `,
                [incidentRows.map((x) => x.id)]
            );
        }

        await connection.query(
            `
            DELETE FROM incidents
            WHERE trace_id = ?
            `,
            [traceId]
        );

        await connection.query(
            `
            DELETE FROM error_logs
            WHERE trace_id = ?
            `,
            [traceId]
        );

        await connection.query(
            `
            DELETE FROM trace_spans
            WHERE trace_id = ?
            `,
            [traceId]
        );

        await connection.commit();

        res.json({
            message: "Trace deleted successfully"
        });
    } catch (err) {
        await connection.rollback();

        res.status(500).json({
            error: err.message
        });
    } finally {
        connection.release();
    }
});

app.get("/logs", async (req, res) => {
    try {
        const [rows] = await db.query(
            `
            SELECT *
            FROM error_logs
            ORDER BY created_at DESC
            LIMIT 100
            `
        );

        res.json(rows);
    } catch (err) {
        res.status(500).json({
            error: err.message
        });
    }
});

app.get("/logs/:traceId", async (req, res) => {
    try {
        const [rows] = await db.query(
            `
            SELECT *
            FROM error_logs
            WHERE trace_id = ?
            ORDER BY created_at DESC
            `,
            [req.params.traceId]
        );

        res.json(rows);
    } catch (err) {
        res.status(500).json({
            error: err.message
        });
    }
});

app.post("/incidents/detect", async (req, res) => {
    try {
        const [latestFailedSpans] = await db.query(
            `
            SELECT *
            FROM trace_spans
            WHERE is_error = 1
            ORDER BY ended_at DESC
            LIMIT 1
            `
        );

        if (latestFailedSpans.length === 0) {
            return res.json({
                message: "No failed spans found",
                incident: null
            });
        }

        const latestTraceId = latestFailedSpans[0].trace_id;

        const [existing] = await db.query(
            `
            SELECT *
            FROM incidents
            WHERE trace_id = ?
            ORDER BY id DESC
            LIMIT 1
            `,
            [latestTraceId]
        );

        if (existing.length > 0) {
            return res.json({
                message: "Incident already exists",
                incident: existing[0]
            });
        }

        const [failedSpans] = await db.query(
            `
            SELECT *
            FROM trace_spans
            WHERE trace_id = ? AND is_error = 1
            ORDER BY ended_at ASC
            `,
            [latestTraceId]
        );

        const firstFailed = failedSpans[0];

        const title = `Failure detected in trace ${latestTraceId}`;
        const description = firstFailed.error_message || "One or more services returned 5xx errors";

        const [result] = await db.query(
            `
            INSERT INTO incidents
                (trace_id, root_service_name, title, description, severity, status)
            VALUES (?, ?, ?, ?, ?, ?)
            `,
            [
                latestTraceId,
                null,
                title,
                description,
                "high",
                "open"
            ]
        );

        const [incidentRows] = await db.query(
            `SELECT * FROM incidents WHERE id = ?`,
            [result.insertId]
        );

        res.json({
            message: "Incident detected",
            incident: incidentRows[0]
        });
    } catch (err) {
        res.status(500).json({
            error: err.message
        });
    }
});

app.get("/incidents", async (req, res) => {
    try {
        const [rows] = await db.query(
            `
            SELECT *
            FROM incidents
            ORDER BY created_at DESC
            `
        );

        res.json(rows);
    } catch (err) {
        res.status(500).json({
            error: err.message
        });
    }
});

app.get("/incidents/:id", async (req, res) => {
    try {
        const [incidentRows] = await db.query(
            `SELECT * FROM incidents WHERE id = ?`,
            [req.params.id]
        );

        if (incidentRows.length === 0) {
            return res.status(404).json({
                error: "Incident not found"
            });
        }

        const [reportRows] = await db.query(
            `
            SELECT *
            FROM root_cause_reports
            WHERE incident_id = ?
            ORDER BY created_at DESC
            LIMIT 1
            `,
            [req.params.id]
        );

        const incident = incidentRows[0];

        let rcaReport = null;

        if (reportRows.length > 0) {
            rcaReport = {
                ...reportRows[0],
                affected_services: parseJsonField(reportRows[0].affected_services, []),
                evidence: parseJsonField(reportRows[0].evidence, [])
            };
        }

        res.json({
            incident,
            rcaReport
        });
    } catch (err) {
        res.status(500).json({
            error: err.message
        });
    }
});

app.post("/incidents/:id/analyze", async (req, res) => {
    try {
        const [incidentRows] = await db.query(
            `SELECT * FROM incidents WHERE id = ?`,
            [req.params.id]
        );

        if (incidentRows.length === 0) {
            return res.status(404).json({
                error: "Incident not found"
            });
        }

        const incident = incidentRows[0];

        const [failedSpans] = await db.query(
            `
            SELECT
                service_name,
                status_code,
                error_message,
                ended_at
            FROM trace_spans
            WHERE trace_id = ? AND is_error = 1
            ORDER BY ended_at ASC
            `,
            [incident.trace_id]
        );

        if (failedSpans.length === 0) {
            return res.status(400).json({
                error: "No failed span found for this incident"
            });
        }

        const [dependencies] = await db.query(
            `
            SELECT
                from_s.service_name AS from_service,
                to_s.service_name AS to_service
            FROM service_dependencies d
            JOIN services from_s ON from_s.id = d.from_service_id
            JOIN services to_s ON to_s.id = d.to_service_id
            `
        );

        const [logs] = await db.query(
            `
            SELECT service_name, message
            FROM error_logs
            WHERE trace_id = ?
            ORDER BY created_at ASC
            `,
            [incident.trace_id]
        );

        let input = "";

        input += `${failedSpans.length}\n`;

        for (const span of failedSpans) {
            input += `${cleanForEngine(span.service_name)}|${span.status_code || 0}|${cleanForEngine(span.error_message)}\n`;
        }

        input += `${dependencies.length}\n`;

        for (const dep of dependencies) {
            input += `${cleanForEngine(dep.from_service)} ${cleanForEngine(dep.to_service)}\n`;
        }

        input += `${logs.length}\n`;

        for (const log of logs) {
            input += `${cleanForEngine(log.service_name)}|${cleanForEngine(log.message)}\n`;
        }

        const report = await runRcaEngine(input);

        await db.query(
            `
            INSERT INTO root_cause_reports
                (
                    incident_id,
                    root_service_name,
                    confidence_score,
                    affected_services,
                    evidence,
                    suggested_fix
                )
            VALUES (?, ?, ?, ?, ?, ?)
            `,
            [
                incident.id,
                report.rootService,
                report.confidenceScore,
                JSON.stringify(report.affectedServices || []),
                JSON.stringify(report.evidence || []),
                report.suggestedFix || null
            ]
        );

        await db.query(
            `
            UPDATE incidents
            SET status = 'analyzed', root_service_name = ?
            WHERE id = ?
            `,
            [report.rootService, incident.id]
        );

        res.json({
            message: "RCA analysis completed",
            report
        });
    } catch (err) {
        res.status(500).json({
            error: err.message
        });
    }
});

app.get("/demo/services", (req, res) => {
    res.json({
        services: Object.keys(DEMO_SERVICES)
    });
});

app.post("/demo/service-mode", async (req, res) => {
    const serviceName = normalizeServiceName(req.body.serviceName);
    const mode = req.body.mode || "normal";

    const result = await callDemoServiceMode(serviceName, mode);

    if (!result.ok) {
        return res.status(500).json({
            error: "Failed to update demo service mode",
            result
        });
    }

    res.json({
        message: `${serviceName} mode updated`,
        serviceName,
        mode,
        result
    });
});

app.post("/demo/reset-modes", async (req, res) => {
    const results = [];

    for (const serviceName of Object.keys(DEMO_SERVICES)) {
        const result = await callDemoServiceMode(serviceName, "normal");
        results.push(result);
    }

    const failed = results.filter((item) => !item.ok);

    if (failed.length > 0) {
        return res.status(500).json({
            error: "Some demo services failed to reset",
            results
        });
    }

    res.json({
        message: "Demo services reset to normal mode",
        results
    });
});

app.post("/demo/payment-mode", async (req, res) => {
    const mode = req.body.mode || "normal";

    const result = await callDemoServiceMode("payment-service", mode);

    if (!result.ok) {
        return res.status(500).json({
            error: "Failed to update payment-service mode",
            result
        });
    }

    res.json({
        message: "payment-service mode updated",
        mode,
        result
    });
});

app.post("/demo/order", async (req, res) => {
    try {
        const response = await axios.post("http://localhost:5000/order", {
            userId: req.body.userId || 1,
            productId: req.body.productId || 101,
            amount: req.body.amount || 999
        });

        res.json(response.data);
    } catch (err) {
        const status = err.response?.status || 500;
        const traceId =
            err.response?.data?.traceId ||
            err.response?.headers?.["x-trace-id"] ||
            null;

        res.status(status).json({
            error: err.response?.data?.error || err.message,
            traceId,
            gatewayStatus: status,
            gatewayResponse: err.response?.data || null
        });
    }
});

app.listen(PORT, () => {
    console.log(`TracePilot backend running on port ${PORT}`);
});