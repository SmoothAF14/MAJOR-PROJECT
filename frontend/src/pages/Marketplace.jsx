import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { listOffers, createOffer, executeTrade, cancelOffer } from "@/lib/api";
import { toast } from "sonner";
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Plus, Lightning, X, ArrowsLeftRight, SunHorizon, Wind, Drop, Flame, CheckCircle } from "@phosphor-icons/react";

const SOURCES = [
    { value: "solar", label: "Solar", icon: SunHorizon, color: "#FFB000" },
    { value: "wind", label: "Wind", icon: Wind, color: "#00F0FF" },
    { value: "hydro", label: "Hydro", icon: Drop, color: "#39FF14" },
    { value: "geothermal", label: "Geothermal", icon: Flame, color: "#ff3860" },
];

function srcMeta(s) { return SOURCES.find((x) => x.value === s) || SOURCES[0]; }

function CreateOfferDialog({ user, onCreated }) {
    const [open, setOpen] = useState(false);
    const [type, setType] = useState(user.role === "prosumer" ? "sell" : "buy");
    const [kwh, setKwh] = useState("");
    const [price, setPrice] = useState("0.85");
    const [source, setSource] = useState("solar");
    const [submitting, setSubmitting] = useState(false);

    const submit = async (e) => {
        e.preventDefault();
        const k = parseFloat(kwh);
        const p = parseFloat(price);
        if (!k || !p || k <= 0 || p <= 0) {
            toast.error("Enter valid kWh and price");
            return;
        }
        setSubmitting(true);
        try {
            await createOffer({
                user_id: user.id, type, kwh: k, price_per_token: p, source,
            });
            toast.success(`${type === "sell" ? "Sell" : "Buy"} offer posted to chain`);
            setOpen(false);
            setKwh("");
            onCreated?.();
        } catch (err) {
            toast.error(err?.response?.data?.detail || "Failed to create offer");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <button
                    data-testid="open-create-offer-btn"
                    className="px-4 py-2.5 bg-[#00f0ff] text-[#050505] font-mono text-xs uppercase tracking-[0.2em] font-bold hover:bg-[#39ff14] transition shadow-[0_0_18px_rgba(0,240,255,0.4)] flex items-center gap-2"
                >
                    <Plus size={14} weight="bold" /> Post Offer
                </button>
            </DialogTrigger>
            <DialogContent className="bg-[#0f1015] border border-[#00f0ff]/30 text-white max-w-md trace-card !fixed max-h-[calc(100vh-2rem)] max-h-[calc(100dvh-2rem)] !overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="font-display text-2xl font-black tracking-tighter">
                        New {type === "sell" ? "Sell" : "Buy"} Offer
                    </DialogTitle>
                    <div className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#8a8d98]">// smart-contract draft</div>
                </DialogHeader>
                <form onSubmit={submit} className="space-y-4 mt-2">
                    {user.role === "prosumer" && (
                        <div className="grid grid-cols-2 gap-2">
                            {["sell", "buy"].map((t) => (
                                <button
                                    key={t}
                                    type="button"
                                    onClick={() => setType(t)}
                                    data-testid={`offer-type-${t}`}
                                    className={`p-3 border font-mono text-xs uppercase tracking-wider transition ${
                                        type === t
                                            ? t === "sell" ? "border-[#39ff14] bg-[#39ff14]/10 text-[#39ff14]" : "border-[#FFB000] bg-[#FFB000]/10 text-[#FFB000]"
                                            : "border-[#00f0ff]/20 text-[#8a8d98] hover:text-white"
                                    }`}
                                >
                                    {t}
                                </button>
                            ))}
                        </div>
                    )}

                    <div>
                        <label className="block text-[10px] font-mono uppercase tracking-[0.22em] text-[#8a8d98] mb-1">kWh quantity</label>
                        <input
                            type="number" step="0.01" min="0" value={kwh}
                            onChange={(e) => setKwh(e.target.value)}
                            data-testid="offer-kwh-input"
                            placeholder="100"
                            className="w-full bg-[#050505] border border-[#00f0ff]/20 focus:border-[#00f0ff] px-4 py-3 font-mono text-sm"
                        />
                        <div className="text-[10px] font-mono text-[#8a8d98] mt-1">backed wallet: {user.balance.toFixed(2)} ENRG</div>
                    </div>
                    <div>
                        <label className="block text-[10px] font-mono uppercase tracking-[0.22em] text-[#8a8d98] mb-1">price per kWh (ENRG)</label>
                        <input
                            type="number" step="0.001" min="0" value={price}
                            onChange={(e) => setPrice(e.target.value)}
                            data-testid="offer-price-input"
                            className="w-full bg-[#050505] border border-[#00f0ff]/20 focus:border-[#00f0ff] px-4 py-3 font-mono text-sm"
                        />
                    </div>
                    <div>
                        <label className="block text-[10px] font-mono uppercase tracking-[0.22em] text-[#8a8d98] mb-1">source</label>
                        <Select value={source} onValueChange={setSource}>
                            <SelectTrigger data-testid="offer-source-trigger" className="bg-[#050505] border-[#00f0ff]/20 text-white font-mono rounded-none">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="bg-[#0f1015] border-[#00f0ff]/30 text-white rounded-none">
                                {SOURCES.map((s) => (
                                    <SelectItem key={s.value} value={s.value} className="font-mono">
                                        {s.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    {kwh && price && (
                        <div className="border border-[#00f0ff]/20 p-3 bg-[#050505]">
                            <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#8a8d98]">// estimated total</div>
                            <div className="font-mono text-xl text-[#39ff14] tabular-nums">
                                {(parseFloat(kwh || 0) * parseFloat(price || 0)).toFixed(3)} ENRG
                            </div>
                        </div>
                    )}
                    <DialogFooter>
                        <button
                            type="submit" disabled={submitting}
                            data-testid="offer-submit-btn"
                            className="w-full px-6 py-3 bg-[#00f0ff] text-[#050505] font-mono text-xs uppercase tracking-[0.22em] font-bold hover:bg-[#39ff14] transition disabled:opacity-60"
                        >
                            {submitting ? "Signing…" : "Sign & Broadcast"}
                        </button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function TradeAnimation({ tx, onClose }) {
    return (
        <AnimatePresence>
            {tx && (
                <motion.div
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    className="fixed inset-0 z-50 grid place-items-center bg-[#050505]/80 backdrop-blur-sm"
                    onClick={onClose}
                >
                    <motion.div
                        initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9 }}
                        className="bg-[#0f1015] border border-[#39ff14]/40 p-8 max-w-lg w-[90%] scanlines relative"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <CheckCircle size={36} weight="fill" className="text-[#39ff14] mb-3" />
                        <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#8a8d98]">// settlement complete</div>
                        <h3 className="font-display text-2xl font-black tracking-tighter mt-1 mb-4">Block #{tx.block_index} mined</h3>
                        <div className="font-mono text-xs space-y-2">
                            <div className="flex justify-between"><span className="text-[#8a8d98]">kWh</span><span className="text-white">{tx.kwh}</span></div>
                            <div className="flex justify-between"><span className="text-[#8a8d98]">total</span><span className="text-[#39ff14]">{tx.total_tokens.toFixed(3)} ENRG</span></div>
                            <div className="flex justify-between"><span className="text-[#8a8d98]">co₂ saved</span><span className="text-[#00f0ff]">{tx.co2_saved_kg.toFixed(2)} kg</span></div>
                            <div className="flex justify-between gap-2"><span className="text-[#8a8d98]">block hash</span><span className="text-[#00f0ff] truncate max-w-[260px]">{tx.block_hash}</span></div>
                        </div>
                        <svg className="w-full h-12 mt-4" viewBox="0 0 400 40" preserveAspectRatio="none">
                            <line x1="20" y1="20" x2="380" y2="20" stroke="#00f0ff" strokeWidth="2" className="energy-flow" />
                            <circle cx="20" cy="20" r="6" fill="#39ff14" />
                            <circle cx="380" cy="20" r="6" fill="#FFB000" />
                        </svg>
                        <button
                            onClick={onClose}
                            data-testid="close-trade-modal"
                            className="mt-4 w-full px-4 py-2.5 border border-[#00f0ff]/40 text-[#00f0ff] font-mono text-xs uppercase tracking-[0.22em] hover:bg-[#00f0ff]/10"
                        >Close</button>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}

export default function Marketplace() {
    const { user, refresh } = useAuth();
    const [offers, setOffers] = useState([]);
    const [filter, setFilter] = useState("all");
    const [executing, setExecuting] = useState(null);
    const [lastTx, setLastTx] = useState(null);

    const load = async () => {
        const all = await listOffers({ status: "open" });
        setOffers(all);
    };

    useEffect(() => {
        load();
        const t = setInterval(load, 6000);
        return () => clearInterval(t);
    }, []);

    const filtered = useMemo(() => {
        if (filter === "all") return offers;
        return offers.filter((o) => o.type === filter);
    }, [offers, filter]);

    const sells = filtered.filter((o) => o.type === "sell").sort((a, b) => a.price_per_token - b.price_per_token);
    const buys = filtered.filter((o) => o.type === "buy").sort((a, b) => b.price_per_token - a.price_per_token);

    const handleExecute = async (offer) => {
        setExecuting(offer.id);
        try {
            const tx = await executeTrade({ offer_id: offer.id, counterparty_user_id: user.id });
            setLastTx(tx);
            toast.success(`Trade settled — block #${tx.block_index}`);
            await refresh();
            await load();
        } catch (err) {
            toast.error(err?.response?.data?.detail || "Trade failed");
        } finally {
            setExecuting(null);
        }
    };

    const handleCancel = async (offer) => {
        try {
            await cancelOffer(offer.id, user.id);
            toast.success("Offer cancelled");
            load();
        } catch (err) {
            toast.error(err?.response?.data?.detail || "Cancel failed");
        }
    };

    const OfferRow = ({ o }) => {
        const meta = srcMeta(o.source);
        const Icon = meta.icon;
        const mine = o.user_id === user.id;
        const canTake = !mine && (
            (o.type === "sell" && user.balance >= o.kwh * o.price_per_token) ||
            (o.type === "buy" && user.role === "prosumer" && user.balance >= o.kwh)
        );
        return (
            <motion.div
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="grid grid-cols-12 gap-3 items-center border border-[#00f0ff]/15 px-4 py-3 hover:border-[#00f0ff]/50 hover:bg-[#00f0ff]/[0.02] transition"
                data-testid={`offer-row-${o.id}`}
            >
                <div className="col-span-2 flex items-center gap-2">
                    <Icon size={16} weight="duotone" style={{ color: meta.color }} />
                    <span className="font-mono text-[10px] uppercase tracking-wider" style={{ color: meta.color }}>{o.source}</span>
                </div>
                <div className="col-span-3 font-mono text-xs text-white truncate">
                    {o.user_name} {mine && <span className="text-[#FFB000]">(you)</span>}
                </div>
                <div className="col-span-2 font-mono text-sm text-white tabular-nums">{o.kwh} <span className="text-[#8a8d98] text-xs">kWh</span></div>
                <div className="col-span-2 font-mono text-sm tabular-nums" style={{ color: o.type === "sell" ? "#39ff14" : "#FFB000" }}>
                    {o.price_per_token.toFixed(3)}
                </div>
                <div className="col-span-1 font-mono text-xs text-[#00f0ff] tabular-nums">{(o.kwh * o.price_per_token).toFixed(2)}</div>
                <div className="col-span-2 flex justify-end gap-2">
                    {mine ? (
                        <button
                            onClick={() => handleCancel(o)}
                            data-testid={`cancel-${o.id}`}
                            className="p-1.5 border border-[#ff3860]/30 text-[#ff3860] hover:bg-[#ff3860]/10 transition"
                            title="Cancel"
                        ><X size={14} weight="bold" /></button>
                    ) : (
                        <button
                            onClick={() => handleExecute(o)}
                            disabled={!canTake || executing === o.id}
                            data-testid={`take-offer-${o.id}`}
                            className={`px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider flex items-center gap-1.5 transition ${
                                canTake
                                    ? o.type === "sell" ? "bg-[#39ff14] text-[#050505] hover:bg-[#00f0ff]" : "bg-[#FFB000] text-[#050505] hover:bg-[#00f0ff]"
                                    : "border border-[#00f0ff]/15 text-[#8a8d98] cursor-not-allowed"
                            }`}
                        >
                            <ArrowsLeftRight size={12} weight="bold" />
                            {executing === o.id ? "…" : (o.type === "sell" ? "Buy" : "Fulfill")}
                        </button>
                    )}
                </div>
            </motion.div>
        );
    };

    return (
        <div className="max-w-[1500px] mx-auto px-6 lg:px-10 py-8">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
                <div>
                    <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#8a8d98]">// market/order-book</div>
                    <h1 className="font-display text-3xl md:text-4xl font-black tracking-tighter mt-1">Energy Marketplace</h1>
                    <div className="font-mono text-xs text-[#8a8d98] mt-1">{offers.length} open · settles instantly</div>
                </div>
                <div className="flex items-center gap-3">
                    <div className="flex border border-[#00f0ff]/20" data-testid="market-filter">
                        {["all", "sell", "buy"].map((f) => (
                            <button
                                key={f}
                                onClick={() => setFilter(f)}
                                data-testid={`filter-${f}`}
                                className={`px-4 py-2 font-mono text-[10px] uppercase tracking-[0.22em] transition ${
                                    filter === f ? "bg-[#00f0ff]/15 text-[#00f0ff]" : "text-[#8a8d98] hover:text-white"
                                }`}
                            >{f}</button>
                        ))}
                    </div>
                    <CreateOfferDialog user={user} onCreated={load} />
                </div>
            </div>

            {/* Header */}
            <div className="grid grid-cols-12 gap-3 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.22em] text-[#8a8d98] border-b border-[#00f0ff]/15">
                <div className="col-span-2">source</div>
                <div className="col-span-3">node</div>
                <div className="col-span-2">qty</div>
                <div className="col-span-2">price/kWh</div>
                <div className="col-span-1">total</div>
                <div className="col-span-2 text-right">action</div>
            </div>

            <div className="grid lg:grid-cols-2 gap-4 mt-4">
                {/* Sell side */}
                <div>
                    <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#39ff14] mb-2 flex items-center gap-2">
                        <span className="w-2 h-2 bg-[#39ff14]" /> ASKS · {sells.length}
                    </div>
                    <div className="space-y-2">
                        {sells.length ? sells.map((o) => <OfferRow key={o.id} o={o} />)
                            : <div className="text-[#8a8d98] font-mono text-xs">No sell orders.</div>}
                    </div>
                </div>
                {/* Buy side */}
                <div>
                    <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#FFB000] mb-2 flex items-center gap-2">
                        <span className="w-2 h-2 bg-[#FFB000]" /> BIDS · {buys.length}
                    </div>
                    <div className="space-y-2">
                        {buys.length ? buys.map((o) => <OfferRow key={o.id} o={o} />)
                            : <div className="text-[#8a8d98] font-mono text-xs">No buy orders.</div>}
                    </div>
                </div>
            </div>

            <div className="mt-10 p-4 border border-[#00f0ff]/15 bg-[#0f1015] flex flex-wrap items-center gap-4">
                <Lightning size={18} className="text-[#00f0ff]" weight="fill" />
                <span className="font-mono text-xs text-[#a8acb8]">
                    Tap any offer to take it. Trades settle on-chain instantly via the smart-contract escrow simulator.
                </span>
            </div>

            <TradeAnimation tx={lastTx} onClose={() => setLastTx(null)} />
        </div>
    );
}
