import { Client } from "pg";
import { Router } from "express";

const pgClient = new Client({
    user: 'your_user',
    host: 'localhost',
    database: 'my_database',
    password: 'your_password',
    port: 5432,
});
pgClient.connect();

export const tradesRouter = Router();

tradesRouter.get("/", async (req, res) => {
    const { symbol } = req.query;
    try {
        let result;
        if (symbol) {
            result = await pgClient.query(
                `SELECT time, price, volume, currency_code
                 FROM tata_prices
                 WHERE currency_code = $1 AND volume IS NOT NULL AND volume > 0
                 ORDER BY time DESC
                 LIMIT 50`,
                [symbol]
            );
        } else {
            result = await pgClient.query(
                `SELECT time, price, volume, currency_code
                 FROM tata_prices
                 WHERE currency_code IS NOT NULL AND volume IS NOT NULL AND volume > 0
                 ORDER BY time DESC
                 LIMIT 50`
            );
        }
        res.json(result.rows.map((row, index) => ({
            id: index,
            price: row.price?.toString() ?? "0",
            quantity: row.volume?.toString() ?? "0",
            quoteQuantity: ((Number(row.price) || 0) * (Number(row.volume) || 0)).toFixed(2),
            timestamp: new Date(row.time).getTime(),
            isBuyerMaker: false,
            market: row.currency_code
        })));
    } catch (err) {
        console.log(err);
        res.json([]);
    }
});
