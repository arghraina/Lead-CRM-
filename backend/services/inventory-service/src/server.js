const express = require("express");
const cors = require("cors");

const traceMiddleware = require("../../../shared/trace");
const httpClient = require("../../../shared/httpClient");

const app = express();
app.use(cors());
app.use(express.json());

const SERVICE_NAME = "inventory-service";
const PORT = 5004;

let inventoryMode = "normal";

app.use(traceMiddleware({
    serviceName: SERVICE_NAME,
    port: PORT,
    baseUrl: `http://localhost:${PORT}`
}));

app.get("/health", (req, res) => {
    res.json({
        status: "ok",
        service: SERVICE_NAME,
        mode: inventoryMode
    });
});

app.post("/mode", (req, res) => {
    inventoryMode = req.body.mode || "normal";

    res.json({
        message: "Inventory mode updated",
        mode: inventoryMode
    });
});

app.post("/inventory/reserve", (req, res) => {
    if (inventoryMode === "fail") {
        res.locals.traceErrorMessage = "Inventory reservation failed";

        return res.status(500).json({
            error: "Inventory reservation failed"
        });
    }

    if (inventoryMode === "config_error") {
        res.locals.traceErrorMessage = "INVENTORY_DB_URL missing in inventory-service configuration";

        return res.status(500).json({
            error: "INVENTORY_DB_URL missing in inventory-service configuration"
        });
    }

    const productId = req.body.productId;

    if (!productId) {
        res.locals.traceErrorMessage = "Missing productId for inventory reservation";

        return res.status(500).json({
            error: "Missing productId for inventory reservation"
        });
    }

    res.json({
        message: "Inventory reserved",
        productId,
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