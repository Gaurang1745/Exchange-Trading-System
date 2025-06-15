import axios from "axios";
import { Depth, KLine, Ticker, Trade } from "./types";

const BASE_URL = "http://localhost:3000/api/v1";

export async function getTicker(market: string): Promise<Ticker> {
    const tickers = await getTickers();
    const ticker = tickers.find(t => t.symbol === market);
    if (!ticker) {
        throw new Error(`No ticker found for ${market}`);
    }
    return ticker;
}

export async function getTickers(): Promise<Ticker[]> {
    const response = await axios.get(`${BASE_URL}/tickers`);
    return response.data;
}


export async function getDepth(market: string): Promise<Depth> {
    const response = await axios.get(`${BASE_URL}/depth?symbol=${market}`);
    return response.data;
}
export async function getTrades(market: string): Promise<Trade[]> {
    const response = await axios.get(`${BASE_URL}/trades?symbol=${market}`);
    return response.data;
}

export async function getBalance(userId: string): Promise<Record<string, { available: number; locked: number }>> {
    const response = await axios.get(`${BASE_URL}/balance?userId=${userId}`);
    return response.data;
}

export async function getOpenOrders(userId: string, market?: string): Promise<any[]> {
    const url = market
        ? `${BASE_URL}/order/open?userId=${userId}&market=${market}`
        : `${BASE_URL}/order/open?userId=${userId}`;
    const response = await axios.get(url);
    return response.data;
}

export async function cancelOrder(orderId: string, market: string): Promise<any> {
    const response = await axios.delete(`${BASE_URL}/order`, {
        data: { orderId, market }
    });
    return response.data;
}

export async function getKlines(market: string, interval: string, startTime: number, endTime: number): Promise<KLine[]> {
    const response = await axios.get(`${BASE_URL}/klines?symbol=${market}&interval=${interval}&startTime=${startTime}&endTime=${endTime}`);
    const data: KLine[] = response.data;
    return data.sort((x, y) => (Number(x.end) < Number(y.end) ? -1 : 1));
}
