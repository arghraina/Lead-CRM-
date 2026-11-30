const axios = require("axios");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });

const TRACEPILOT_URL = process.env.TRACEPILOT_URL || "http://localhost:7000";

async function logError(traceId, serviceName, message, metadata = {}) {
    try {
        await axios.post(`${TRACEPILOT_URL}/ingest/log`, {
            traceId,
            serviceName,
            level: "error",
            message,
            metadata
        });
    } catch (err) {
        console.log("TracePilot log ingestion failed:", err.message);
    }
}

module.exports = {
    logError
};