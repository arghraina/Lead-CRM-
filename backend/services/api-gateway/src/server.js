const express = require("express");
const cors = require("cors");

const traceMiddleware = require("../../../shared/trace");
const httpClient = require("../../../shared/httpClient");

const app = express();
app.use(cors());
app.use(express.json());

const SERVICE_NAME = "api-gateway";
const PORT = 5000;

const AUTH_SERVICE_URL = "http://localhost:5001";
const ORDER_SERVICE_URL = "http://localhost:5002";

app.use(traceMiddleware({
    serviceName: SERVICE_NAME,
    port: PORT,
    baseUrl: `http://localhost:${PORT}`
}));

app.get("/health", (req, res) => {
    res.json({
        status: "ok",
        service: SERVICE_NAME
    });
});

app.post("/order", async (req, res) => {
    try {
        const traceId = req.trace.traceId;
        const parentSpanId = req.trace.spanId;

        const authResponse = await httpClient.post({
            url: `${AUTH_SERVICE_URL}/auth/validate`,
            fromService: SERVICE_NAME,
            toService: "auth-service",
            traceId,
            parentSpanId,
            data: {
                userId: req.body.userId
            }
        });

        if (!authResponse.data.valid) {
            return res.status(401).json({
                error: "User authentication failed"
            });
        }

        const orderResponse = await httpClient.post({
            url: `${ORDER_SERVICE_URL}/orders`,
            fromService: SERVICE_NAME,
            toService: "order-service",
            traceId,
            parentSpanId,
            data: {
                userId: req.body.userId,
                productId: req.body.productId,
                amount: req.body.amount
            }
        });

        res.json({
            message: "Order completed from api-gateway",
            traceId,
            order: orderResponse.data
        });
    } catch (err) {
        const message = err.response?.data?.error || err.message;
        res.locals.traceErrorMessage = message;

        res.status(500).json({
            error: message
        });
    }
});

app.listen(PORT, async () => {
    console.log(`${SERVICE_NAME} running on port ${PORT}`);

    await httpClient.registerService(
        SERVICE_NAME,
        PORT,
        `http://localhost:${PORT}`
    );
});