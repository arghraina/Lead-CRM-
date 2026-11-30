const axios = require("axios");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });

const TRACEPILOT_URL = process.env.TRACEPILOT_URL || "http://localhost:7000";

async function safePost(url, data) {
    try {
        await axios.post(url, data, { timeout: 1500 });
    } catch (err) {
        console.log("TracePilot ingestion failed:", err.message);
    }
}

async function registerService(serviceName, port, baseUrl) {
    if (!serviceName) return;

    await safePost(`${TRACEPILOT_URL}/ingest/service`, {
        serviceName,
        serviceType: "backend",
        port,
        baseUrl
    });
}

async function registerDependency(fromService, toService, dependencyType = "HTTP") {
    if (!fromService || !toService) return;

    await safePost(`${TRACEPILOT_URL}/ingest/dependency`, {
        fromService,
        toService,
        dependencyType
    });
}

async function request({
    method,
    url,
    fromService,
    toService,
    traceId,
    parentSpanId = null,
    data = {},
    headers = {},
    timeout = 5000
}) {
    await registerDependency(fromService, toService, "HTTP");

    const finalHeaders = {
        ...headers,
        "x-trace-id": traceId,
        "x-caller-service": fromService
    };

    if (parentSpanId) {
        finalHeaders["x-parent-span-id"] = parentSpanId;
    }

    return axios({
        method,
        url,
        data,
        headers: finalHeaders,
        timeout
    });
}

async function get({
    url,
    fromService,
    toService,
    traceId,
    parentSpanId = null,
    headers = {},
    timeout = 5000
}) {
    return request({
        method: "GET",
        url,
        fromService,
        toService,
        traceId,
        parentSpanId,
        headers,
        timeout
    });
}

async function post({
    url,
    fromService,
    toService,
    traceId,
    parentSpanId = null,
    data = {},
    headers = {},
    timeout = 5000
}) {
    return request({
        method: "POST",
        url,
        fromService,
        toService,
        traceId,
        parentSpanId,
        data,
        headers,
        timeout
    });
}

module.exports = {
    registerService,
    registerDependency,
    get,
    post
};