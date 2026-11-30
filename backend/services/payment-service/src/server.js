const express = require("express");
const cors = require("cors");

const traceMiddleware = require("../../../shared/trace");
const httpClient = require("../../../shared/httpClient");

const app = express();
app.use(cors());
app.use(express.json());

const SERVICE_NAME = "payment-service";
const PORT = 5003;

let paymentMode = "normal";

function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

app.use(traceMiddleware({
    serviceName: SERVICE_NAME,
    port: PORT,
    baseUrl: `http://localhost:${PORT}`
}));

app.get("/health", (req, res) => {
    res.json({
        status: "ok",
        service: SERVICE_NAME,
        mode: paymentMode
    });
});

app.post("/mode", (req, res) => {
    paymentMode = req.body.mode || "normal";

    res.json({
        message: "Payment mode updated",
        mode: paymentMode
    });
});

app.post("/payment/charge", async (req, res) => {
    if (paymentMode === "fail") {
        res.locals.traceErrorMessage = "Payment provider returned 500 error";

        return res.status(500).json({
            error: "Payment provider returned 500 error"
        });
    }

    if (paymentMode === "config_error") {
        res.locals.traceErrorMessage = "PAYMENT_SECRET missing in payment-service configuration";

        return res.status(500).json({
            error: "PAYMENT_SECRET missing in payment-service configuration"
        });
    }

    if (paymentMode === "slow") {
        await delay(2000);
    }

    res.json({
        message: "Payment successful",
        amount: req.body.amount,
        mode: paymentMode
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