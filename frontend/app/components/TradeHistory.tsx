"use client";
import { useState, useEffect, useCallback } from "react";
import { getOpenOrders, cancelOrder, getTrades } from "../utils/httpClient";

const USER_ID = "5";

export function TradeHistory({ market }: { market: string }) {
    const [activeTab, setActiveTab] = useState<"open" | "history">("open");
    const [openOrders, setOpenOrders] = useState<any[]>([]);
    const [trades, setTrades] = useState<any[]>([]);
    const [cancelling, setCancelling] = useState<string | null>(null);

    const fetchOpenOrders = useCallback(async () => {
        try {
            const orders = await getOpenOrders(USER_ID);
            setOpenOrders(Array.isArray(orders) ? orders : []);
        } catch (e) {
            console.error(e);
        }
    }, []);

    const fetchTrades = useCallback(async () => {
        try {
            const t = await getTrades(market);
            setTrades(Array.isArray(t) ? t : []);
        } catch (e) {
            console.error(e);
        }
    }, [market]);

    useEffect(() => {
        fetchOpenOrders();
        fetchTrades();
        const interval = setInterval(() => {
            fetchOpenOrders();
            fetchTrades();
        }, 5000);
        return () => clearInterval(interval);
    }, [fetchOpenOrders, fetchTrades]);

    const handleCancel = async (orderId: string, orderMarket: string) => {
        setCancelling(orderId);
        try {
            await cancelOrder(orderId, orderMarket);
            await fetchOpenOrders();
        } catch (e) {
            console.error(e);
        }
        setCancelling(null);
    };

    return (
        <div className="flex flex-col border-t border-slate-800" style={{ height: "250px" }}>
            <div className="flex flex-row border-b border-slate-800">
                <button
                    className={`px-4 py-2 text-sm font-medium ${activeTab === "open" ? "text-baseTextHighEmphasis border-b-2 border-accentBlue" : "text-baseTextMedEmphasis hover:text-baseTextHighEmphasis"}`}
                    onClick={() => setActiveTab("open")}
                >
                    Open Orders ({openOrders.length})
                </button>
                <button
                    className={`px-4 py-2 text-sm font-medium ${activeTab === "history" ? "text-baseTextHighEmphasis border-b-2 border-accentBlue" : "text-baseTextMedEmphasis hover:text-baseTextHighEmphasis"}`}
                    onClick={() => setActiveTab("history")}
                >
                    Trade History
                </button>
            </div>
            <div className="overflow-auto flex-1">
                {activeTab === "open" ? (
                    <OpenOrdersTable orders={openOrders} onCancel={handleCancel} cancelling={cancelling} />
                ) : (
                    <TradeHistoryTable trades={trades} />
                )}
            </div>
        </div>
    );
}

function OpenOrdersTable({ orders, onCancel, cancelling }: { orders: any[]; onCancel: (id: string, market: string) => void; cancelling: string | null }) {
    if (orders.length === 0) {
        return <div className="text-baseTextMedEmphasis text-xs p-4 text-center">No open orders</div>;
    }
    return (
        <table className="w-full text-xs">
            <thead className="sticky top-0 bg-baseBackgroundL1">
                <tr className="text-baseTextMedEmphasis border-b border-slate-800">
                    <th className="p-2 text-left font-normal">Market</th>
                    <th className="p-2 text-left font-normal">Side</th>
                    <th className="p-2 text-right font-normal">Price</th>
                    <th className="p-2 text-right font-normal">Qty</th>
                    <th className="p-2 text-right font-normal">Filled</th>
                    <th className="p-2 text-right font-normal">Action</th>
                </tr>
            </thead>
            <tbody>
                {orders.map((order: any) => (
                    <tr key={order.orderId} className="border-b border-slate-800/50 hover:bg-baseBackgroundL2">
                        <td className="p-2 text-baseTextHighEmphasis">{order.market || 'SOL_USDC'}</td>
                        <td className={`p-2 font-medium ${order.side === "buy" ? "text-greenText" : "text-redText"}`}>
                            {order.side.toUpperCase()}
                        </td>
                        <td className="p-2 text-right text-baseTextHighEmphasis">{Number(order.price).toFixed(2)}</td>
                        <td className="p-2 text-right text-baseTextHighEmphasis">{order.quantity}</td>
                        <td className="p-2 text-right text-baseTextMedEmphasis">{order.filled ?? 0}</td>
                        <td className="p-2 text-right">
                            <button
                                className="text-redText hover:text-red-400 text-xs underline"
                                onClick={() => onCancel(order.orderId, order.market || 'SOL_USDC')}
                                disabled={cancelling === order.orderId}
                            >
                                {cancelling === order.orderId ? "..." : "Cancel"}
                            </button>
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
}

function TradeHistoryTable({ trades }: { trades: any[] }) {
    if (trades.length === 0) {
        return <div className="text-baseTextMedEmphasis text-xs p-4 text-center">No trades yet</div>;
    }
    return (
        <table className="w-full text-xs">
            <thead className="sticky top-0 bg-baseBackgroundL1">
                <tr className="text-baseTextMedEmphasis border-b border-slate-800">
                    <th className="p-2 text-left font-normal">Time</th>
                    <th className="p-2 text-left font-normal">Market</th>
                    <th className="p-2 text-right font-normal">Price</th>
                    <th className="p-2 text-right font-normal">Quantity</th>
                    <th className="p-2 text-right font-normal">Total</th>
                </tr>
            </thead>
            <tbody>
                {trades.map((trade, i) => (
                    <tr key={`${i}-${trade.timestamp}`} className="border-b border-slate-800/50 hover:bg-baseBackgroundL2">
                        <td className="p-2 text-baseTextMedEmphasis">
                            {new Date(trade.timestamp).toLocaleTimeString()}
                        </td>
                        <td className="p-2 text-baseTextHighEmphasis">{trade.market || 'SOL_USDC'}</td>
                        <td className="p-2 text-right text-baseTextHighEmphasis">{Number(trade.price).toFixed(2)}</td>
                        <td className="p-2 text-right text-baseTextHighEmphasis">{trade.quantity}</td>
                        <td className="p-2 text-right text-baseTextMedEmphasis">{trade.quoteQuantity}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
}
