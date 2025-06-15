"use client";
import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { getDepth, getBalance } from "../utils/httpClient";

export function SwapUI({ market }: {market: string}) {
    const [price, setPrice] = useState('');
    const [quantity, setQuantity] = useState('');
    const [activeTab, setActiveTab] = useState('buy');
    const [type, setType] = useState('limit');
    const [loading, setLoading] = useState(false);
    const [bestAsk, setBestAsk] = useState<string | null>(null);
    const [bestBid, setBestBid] = useState<string | null>(null);
    const [status, setStatus] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
    const [balance, setBalance] = useState<Record<string, { available: number; locked: number }>>({});

    const baseAsset = market.split("_")[0];
    const quoteAsset = market.split("_")[1];

    const marketPrice = activeTab === 'buy' ? bestAsk : bestBid;
    const total = type === 'limit'
        ? (Number(price) * Number(quantity)) || 0
        : (Number(marketPrice || 0) * Number(quantity)) || 0;

    const fetchDepth = useCallback(() => {
        getDepth(market).then((d) => {
            if (d.asks && d.asks.length > 0) {
                setBestAsk(d.asks[0][0]);
            }
            if (d.bids && d.bids.length > 0) {
                setBestBid(d.bids[0][0]);
            }
        }).catch(() => {});
    }, [market]);

    const fetchBalance = useCallback(() => {
        getBalance("5").then(setBalance).catch(() => {});
    }, []);

    useEffect(() => {
        fetchDepth();
        fetchBalance();
        const interval = setInterval(() => { fetchDepth(); fetchBalance(); }, 3000);
        return () => clearInterval(interval);
    }, [fetchDepth, fetchBalance]);

    useEffect(() => {
        if (status) {
            const timer = setTimeout(() => setStatus(null), 3000);
            return () => clearTimeout(timer);
        }
    }, [status]);

    async function handleOrder() {
        if (!quantity || Number(quantity) <= 0) return;
        if (type === 'limit' && !price) return;
        if (type === 'market' && !marketPrice) return;
        setLoading(true);
        try {
            const orderPrice = type === 'market'
                ? (activeTab === 'buy' ? String(Number(bestAsk || 0) * 1.05) : '0.01')
                : price;
            const res = await axios.post("http://localhost:3000/api/v1/order", {
                market,
                price: orderPrice,
                quantity,
                side: activeTab,
                userId: "5"
            });
            const data = res.data;
            if (data.orderId && data.fills && data.fills.length > 0) {
                const totalFilled = data.fills.reduce((sum: number, f: any) => sum + f.qty, 0);
                const avgPrice = data.fills.reduce((sum: number, f: any) => sum + (f.qty * Number(f.price)), 0) / totalFilled;
                setStatus({ message: `Filled ${totalFilled} @ avg ${avgPrice.toFixed(2)}`, type: 'success' });
            } else if (data.orderId) {
                setStatus({ message: 'Order placed (pending)', type: 'success' });
            } else {
                setStatus({ message: 'Order cancelled - insufficient funds', type: 'error' });
            }
            setQuantity('');
            if (type === 'limit') setPrice('');
            fetchDepth();
            fetchBalance();
        } catch (e: any) {
            console.error(e);
            setStatus({ message: e?.response?.data?.message || 'Order failed', type: 'error' });
        }
        setLoading(false);
    }

    return <div>
        <div className="flex flex-col">
            <div className="flex flex-row h-[60px]">
                <BuyButton activeTab={activeTab} setActiveTab={setActiveTab} />
                <SellButton activeTab={activeTab} setActiveTab={setActiveTab} />
            </div>
            <div className="flex flex-col gap-1">
                <div className="px-3">
                    <div className="flex flex-row flex-0 gap-5 undefined">
                        <LimitButton type={type} setType={setType} />
                        <MarketButton type={type} setType={setType} />
                    </div>
                </div>
                <div className="flex flex-col px-3">
                    <div className="flex flex-col flex-1 gap-3 text-baseTextHighEmphasis">
                        <div className="flex flex-col gap-3">
                            <div className="flex items-center justify-between flex-row">
                                <p className="text-xs font-normal text-baseTextMedEmphasis">Available Balance</p>
                                <p className="font-medium text-xs text-baseTextHighEmphasis">{activeTab === 'buy' ? `${(balance[quoteAsset]?.available ?? 0).toFixed(2)} ${quoteAsset}` : `${(balance[baseAsset]?.available ?? 0).toFixed(4)} ${baseAsset}`}</p>
                            </div>
                        </div>
                        <div className="flex flex-col gap-2">
                            <p className="text-xs font-normal text-baseTextMedEmphasis">
                                Price
                            </p>
                            <div className="flex flex-col relative">
                                <input step="0.01" placeholder="0" className="h-12 rounded-lg border-2 border-solid border-baseBorderLight bg-[var(--background)] pr-12 text-right text-2xl leading-9 text-[$text] placeholder-baseTextMedEmphasis ring-0 transition focus:border-accentBlue focus:ring-0" type="text" value={type === 'market' ? (marketPrice || '') : price} onChange={(e) => setPrice(e.target.value)} disabled={type === 'market'} />
                                <div className="flex flex-row absolute right-1 top-1 p-2">
                                    <p className="text-xs text-baseTextMedEmphasis">{quoteAsset}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="flex flex-col gap-2">
                        <p className="text-xs font-normal text-baseTextMedEmphasis">
                            Quantity
                        </p>
                        <div className="flex flex-col relative">
                            <input step="0.01" placeholder="0" className="h-12 rounded-lg border-2 border-solid border-baseBorderLight bg-[var(--background)] pr-12 text-right text-2xl leading-9 text-[$text] placeholder-baseTextMedEmphasis ring-0 transition focus:border-accentBlue focus:ring-0" type="text" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
                            <div className="flex flex-row absolute right-1 top-1 p-2">
                                <p className="text-xs text-baseTextMedEmphasis">{baseAsset}</p>
                            </div>
                        </div>
                        <div className="flex justify-end flex-row">
                            <p className="font-medium pr-2 text-xs text-baseTextMedEmphasis">≈ {total > 0 ? `${total.toFixed(2)} ${quoteAsset}` : `0.00 ${quoteAsset}`}</p>
                        </div>
                        <div className="flex justify-center flex-row mt-2 gap-3">
                            {[0.25, 0.5, 0.75, 1].map((pct) => (
                                <div key={pct} className="flex items-center justify-center flex-row rounded-full px-[16px] py-[6px] text-xs cursor-pointer bg-baseBackgroundL2 hover:bg-baseBackgroundL3" onClick={() => {
                                    if (activeTab === 'buy') {
                                        const avail = balance[quoteAsset]?.available || 0;
                                        const ep = type === 'market' ? Number(marketPrice || 0) : Number(price || 0);
                                        if (ep > 0) setQuantity(((avail * pct) / ep).toFixed(4));
                                    } else {
                                        const avail = balance[baseAsset]?.available || 0;
                                        setQuantity((avail * pct).toFixed(4));
                                    }
                                }}>
                                    {pct === 1 ? 'Max' : `${pct * 100}%`}
                                </div>
                            ))}
                        </div>
                    </div>
                    <button type="button" className={`font-semibold focus:ring-blue-200 focus:none focus:outline-none text-center h-12 rounded-xl text-base px-4 py-2 my-4 active:scale-98 ${activeTab === 'buy' ? 'bg-greenPrimaryButtonBackground text-greenPrimaryButtonText' : 'bg-redPrimaryButtonBackground text-redPrimaryButtonText'}`} onClick={handleOrder} disabled={loading} data-rac="">{loading ? "Placing..." : activeTab === 'buy' ? 'Buy' : 'Sell'}</button>
                    {status && <p className={`text-xs text-center -mt-2 mb-2 ${status.type === 'success' ? 'text-greenText' : 'text-redText'}`}>{status.message}</p>}
                    <div className="flex justify-between flex-row mt-1">
                        <div className="flex flex-row gap-2">
                            <div className="flex items-center">
                                <input className="form-checkbox rounded border border-solid border-baseBorderMed bg-base-950 font-light text-transparent shadow-none shadow-transparent outline-none ring-0 ring-transparent checked:border-baseBorderMed checked:bg-base-900 checked:hover:border-baseBorderMed focus:bg-base-900 focus:ring-0 focus:ring-offset-0 focus:checked:border-baseBorderMed cursor-pointer h-5 w-5" id="postOnly" type="checkbox" data-rac="" />
                                <label className="ml-2 text-xs">Post Only</label>
                            </div>
                            <div className="flex items-center">
                                <input className="form-checkbox rounded border border-solid border-baseBorderMed bg-base-950 font-light text-transparent shadow-none shadow-transparent outline-none ring-0 ring-transparent checked:border-baseBorderMed checked:bg-base-900 checked:hover:border-baseBorderMed focus:bg-base-900 focus:ring-0 focus:ring-offset-0 focus:checked:border-baseBorderMed cursor-pointer h-5 w-5" id="ioc" type="checkbox" data-rac="" />
                                <label className="ml-2 text-xs">IOC</label>
                            </div>
                        </div>
                </div>
            </div>
        </div>
    </div>
</div>
}

function LimitButton({ type, setType }: { type: string, setType: any }) {
    return <div className="flex flex-col cursor-pointer justify-center py-2" onClick={() => setType('limit')}>
    <div className={`text-sm font-medium py-1 border-b-2 ${type === 'limit' ? "border-accentBlue text-baseTextHighEmphasis" : "border-transparent text-baseTextMedEmphasis hover:border-baseTextHighEmphasis hover:text-baseTextHighEmphasis"}`}>
        Limit
    </div>
</div>
}

function MarketButton({ type, setType }: { type: string, setType: any }) {
    return  <div className="flex flex-col cursor-pointer justify-center py-2" onClick={() => setType('market')}>
    <div className={`text-sm font-medium py-1 border-b-2 ${type === 'market' ? "border-accentBlue text-baseTextHighEmphasis" : "border-b-2 border-transparent text-baseTextMedEmphasis hover:border-baseTextHighEmphasis hover:text-baseTextHighEmphasis"} `}>
        Market
    </div>
    </div>
}

function BuyButton({ activeTab, setActiveTab }: { activeTab: string, setActiveTab: any }) {
    return <div className={`flex flex-col mb-[-2px] flex-1 cursor-pointer justify-center border-b-2 p-4 ${activeTab === 'buy' ? 'border-b-greenBorder bg-greenBackgroundTransparent' : 'border-b-baseBorderMed hover:border-b-baseBorderFocus'}`} onClick={() => setActiveTab('buy')}>
        <p className="text-center text-sm font-semibold text-greenText">
            Buy
        </p>
    </div>
}

function SellButton({ activeTab, setActiveTab }: { activeTab: string, setActiveTab: any }) {
    return <div className={`flex flex-col mb-[-2px] flex-1 cursor-pointer justify-center border-b-2 p-4 ${activeTab === 'sell' ? 'border-b-redBorder bg-redBackgroundTransparent' : 'border-b-baseBorderMed hover:border-b-baseBorderFocus'}`} onClick={() => setActiveTab('sell')}>
        <p className="text-center text-sm font-semibold text-redText">
            Sell
        </p>
    </div>
}