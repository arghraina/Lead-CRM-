const axios = require("axios");
const { randomUUID } = require("crypto");
const path = require("path");

require("dotenv").config({ path: path.join(__dirname, "../.env") });

const TRACEPILOT_URL = process.env.TRACEPILOT_URL || "http://localhost:7000";

function pad(value) {
    return String(value).padStart(2, "0");
}

function toMysqlDate(date) {
    const year = date.getFullYear();
    const month = pad(date.getMonth() + 1);
    const day = pad(date.getDate());
    const hours = pad(date.getHours());
    const minutes = pad(date.getMinutes());
    const seconds = pad(date.getSeconds());

    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

async function safePost(url, data) {
    try {
        await axios.post(url, data, { timeout: 1500 });
    } catch (err) {
        console.log("TracePilot ingestion failed:", err.message);
    }
}

function shouldSkipTracing(req) {
    const routePath = req.path || req.originalUrl || req.url || "";

    if (routePath === "/health") return true;
    if (routePath === "/mode") return true;
    if (routePath === "/favicon.ico") return true;

    return false;
}

function traceMiddleware({ serviceName, port, baseUrl }) {
    return function (req, res, next) {
        if (shouldSkipTracing(req)) {
            return next();
        }

        const traceId = req.headers["x-trace-id"] || randomUUID();
        const parentSpanId = req.headers["x-parent-span-id"] || null;
        const spanId = randomUUID();

        const startedAt = new Date();

        req.trace = {
            traceId,
            spanId,
            parentSpanId,
            serviceName
        };

        res.setHeader("x-trace-id", traceId);
        res.setHeader("x-span-id", spanId);

        res.on("finish", async () => {
            const endedAt = new Date();
            const durationMs = endedAt.getTime() - startedAt.getTime();

            const isError = res.statusCode >= 500;
            const errorMessage = res.locals.traceErrorMessage || null;

            await safePost(`${TRACEPILOT_URL}/ingest/service`, {
                serviceName,
                serviceType: "backend",
                port,
                baseUrl
            });

            await safePost(`${TRACEPILOT_URL}/ingest/span`, {
                traceId,
                spanId,
                parentSpanId,
                serviceName,
                method: req.method,
                routePath: req.originalUrl,
                statusCode: res.statusCode,
                durationMs,
                isError,
                errorMessage,
                startedAt: toMysqlDate(startedAt),
                endedAt: toMysqlDate(endedAt)
            });

            if (isError) {
                await safePost(`${TRACEPILOT_URL}/ingest/log`, {
                    traceId,
                    serviceName,
                    level: "error",
                    message: errorMessage || `HTTP ${res.statusCode} error in ${serviceName}`,
                    metadata: {
                        method: req.method,
                        routePath: req.originalUrl,
                        statusCode: res.statusCode,
                        durationMs
                    }
                });
            }
        });

        next();
    };
}

module.exports = traceMiddleware;