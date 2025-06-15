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

export const tickersRouter = Router();

tickersRouter.get("/", async (req, res) => {
    try {
        const result = await pgClient.query(`
            SELECT
                currency_code,
                first(price, time) AS "firstPrice",
                last(price, time) AS "lastPrice",
                max(price) AS high,
                min(price) AS low,
                sum(volume) AS volume,
                sum(price * volume) AS "quoteVolume",
                count(*) AS trades
            FROM tata_prices
            WHERE time >= NOW() - INTERVAL '24 hours'
              AND currency_code IS NOT NULL
            GROUP BY currency_code
        `);

        res.json(result.rows.map(row => ({
            symbol: row.currency_code,
            firstPrice: row.firstPrice?.toString() ?? "0",
            lastPrice: row.lastPrice?.toString() ?? "0",
            high: row.high?.toString() ?? "0",
            low: row.low?.toString() ?? "0",
            priceChange: ((row.lastPrice ?? 0) - (row.firstPrice ?? 0)).toString(),
            priceChangePercent: row.firstPrice ? (((row.lastPrice - row.firstPrice) / row.firstPrice) * 100).toString() : "0",
            quoteVolume: row.quoteVolume?.toString() ?? "0",
            volume: row.volume?.toString() ?? "0",
            trades: row.trades?.toString() ?? "0",
        })));
    } catch (err) {
        console.log(err);
        res.json([]);
    }
});