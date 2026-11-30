const express = require("express");
const cors = require("cors");

const traceMiddleware = require("../../../shared/trace");
const httpClient = require("../../../shared/httpClient");

const app = express();
app.use(cors());
app.use(express.json());

const SERVICE_NAME = "order-service";
const PORT = 5002;

const PAYMENT_SERVICE_URL = "http://localhost:5003";
const INVENTORY_SERVICE_URL = "http://localhost:5004";

let orderMode = "normal";

app.use(traceMiddleware({
    serviceName: SERVICE_NAME,
    port: PORT,
    baseUrl: `http://localhost:${PORT}`
}));

app.get("/health", (req, res) => {
    res.json({
        status: "ok",
        service: SERVICE_NAME,
        mode: orderMode
    });
});

app.post("/mode", (req, res) => {
    orderMode = req.body.mode || "normal";

    res.json({
        message: "Order mode updated",
        mode: orderMode
    });
});

app.post("/orders", async (req, res) => {
    try {
        const traceId = req.trace.traceId;
        const parentSpanId = req.trace.spanId;

        if (orderMode === "fail") {
            res.locals.traceErrorMessage = "Order service internal processing failed";

            return res.status(500).json({
                error: "Order service internal processing failed"
            });
        }

        if (orderMode === "config_error") {
            res.locals.traceErrorMessage = "ORDER_DB_URL missing in order-service configuration";

            return res.status(500).json({
                error: "ORDER_DB_URL missing in order-service configuration"
            });
        }

        const paymentResponse = await httpClient.post({
            url: `${PAYMENT_SERVICE_URL}/payment/charge`,
            fromService: SERVICE_NAME,
            toService: "payment-service",
            traceId,
            parentSpanId,
            data: {
                userId: req.body.userId,
                amount: req.body.amount
            }
        });

        const inventoryResponse = await httpClient.post({
            url: `${INVENTORY_SERVICE_URL}/inventory/reserve`,
            fromService: SERVICE_NAME,
            toService: "inventory-service",
            traceId,
            parentSpanId,
            data: {
                productId: req.body.productId
            }
        });

        res.json({
            message: "Order created successfully",
            payment: paymentResponse.data,
            inventory: inventoryResponse.data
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