const express = require("express");
const cors = require("cors");

const traceMiddleware = require("../../../shared/trace");
const httpClient = require("../../../shared/httpClient");

const app = express();
app.use(cors());
app.use(express.json());

const SERVICE_NAME = "auth-service";
const PORT = 5001;

let authMode = "normal";

app.use(traceMiddleware({
    serviceName: SERVICE_NAME,
    port: PORT,
    baseUrl: `http://localhost:${PORT}`
}));

app.get("/health", (req, res) => {
    res.json({
        status: "ok",
        service: SERVICE_NAME,
        mode: authMode
    });
});

app.post("/mode", (req, res) => {
    authMode = req.body.mode || "normal";

    res.json({
        message: "Auth mode updated",
        mode: authMode
    });
});

app.post("/auth/validate", (req, res) => {
    if (authMode === "fail") {
        res.locals.traceErrorMessage = "Auth service internal validation failed";

        return res.status(500).json({
            error: "Auth service internal validation failed"
        });
    }

    if (authMode === "config_error") {
        res.locals.traceErrorMessage = "JWT_SECRET missing in auth-service configuration";

        return res.status(500).json({
            error: "JWT_SECRET missing in auth-service configuration"
        });
    }

    const userId = req.body.userId;

    if (!userId) {
        return res.status(401).json({
            valid: false,
            error: "Missing userId"
        });
    }

    res.json({
        valid: true,
        userId,
        service: SERVICE_NAME
    });
});

app.listen(PORT, async () => {
    console.log(`${SERVICE_NAME} running on port ${PORT}`);

    await httpClient.registerService(
        SERVICE_NAME,
        PORT,
        `http://localhost:${PORT}`
    );
});