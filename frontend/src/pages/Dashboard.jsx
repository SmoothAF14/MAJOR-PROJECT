import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { fetchAIInsights, fetchMeter, listOffers, listTransactions, fetchStats } from "@/lib/api";
import {
    Lightning, SunHorizon, Wind, Cube, ChartLineUp, WarningOctagon, CheckCircle, Pulse, Leaf,
} from "@phosphor-icons/react";
import {
    AreaChart, Area, LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip, BarChart, Bar, CartesianGrid,
} from "recharts";

const tooltipStyle = {
    backgroundColor: "#050505",
    border: "1px solid rgba(0,240,255,0.3)",
    color: "#fff",
    fontFamily: "JetBrains Mono, monospace",
    fontSize: "11px",
    borderRadius: 0,
};

function StatTile({ label, value, sub, accent = "#00f0ff", icon: Icon }) {
    return (
        <div className="bg-[#0f1015] border border-[#00f0ff]/20 p-5 hover:-translate-y-0.5 hover:border-[#00f0ff]/50 transition-all">
            <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#8a8d98]">{label}</span>
                {Icon && <Icon size={18} weight="duotone" style={{ color: accent }} />}
            </div>
            <div className="font-display font-black text-3xl mt-3 tabular-nums" style={{ color: accent }}>
                {value}
            </div>
            {sub && <div className="text-[11px] font-mono text-[#8a8d98] mt-1">{sub}</div>}
        </div>
    );
}

function GridGauge({ pct }) {
    const color = pct > 75 ? "#ff3860" : pct > 60 ? "#FFB000" : "#39FF14";
    return (
        <div>
            <div className="flex items-baseline justify-between mb-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#8a8d98]">Grid Load</span>
                <span className="font-mono text-2xl tabular-nums" style={{ color }}>{pct.toFixed(1)}%</span>
            </div>
            <div className="h-2 bg-[#050505] border border-[#00f0ff]/15 relative overflow-hidden">
                <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(100, pct)}%` }}
                    transition={{ duration: 1 }}
                    className="absolute inset-y-0 left-0"
                    style={{ background: color, boxShadow: `0 0 12px ${color}` }}
                />
            </div>
        </div>
    );
}

export default function Dashboard() {
    const { user, refresh } = useAuth();
    const [meter, setMeter] = useState(null);
    const [insights, setInsights] = useState(null);
    const [recent, setRecent] = useState([]);
    const [openOffers, setOpenOffers] = useState([]);
    const [stats, setStats] = useState(null);

    const loadAll = async () => {
        try {
            const [m, ai, tx, off, st] = await Promise.all([
                fetchMeter(user.id),
                fetchAIInsights(),
                listTransactions({ user_id: user.id, limit: 8 }),
                listOffers({ status: "open" }),
                fetchStats(),
            ]);
            setMeter(m);
            setInsights(ai);
            setRecent(tx);
            setOpenOffers(off);
            setStats(st);
        } catch (e) { /* ignore */ }
    };

    useEffect(() => {
        loadAll();
        const t = setInterval(() => fetchMeter(user.id).then(setMeter).catch(() => {}), 5000);
        const t2 = setInterval(refresh, 8000);
        return () => { clearInterval(t); clearInterval(t2); };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user.id]);

    const meterSeries = meter?.series || [];
    const forecast = insights?.forecast_24h || [];

    const sourceMix = useMemo(() => {
        const map = {};
        recent.forEach((t) => { map[t.source] = (map[t.source] || 0) + t.kwh; });
        return Object.entries(map).map(([source, kwh]) => ({ source, kwh: Number(kwh.toFixed(2)) }));
    }, [recent]);

    return (
        <div className="max-w-[1500px] mx-auto px-6 lg:px-10 py-8">
            {/* Header */}
            <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
                <div>
                    <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#8a8d98]">// node/{user.role}</div>
                    <h1 className="font-display text-3xl md:text-4xl font-black tracking-tighter mt-1">
                        Welcome back, <span className="text-[#00f0ff]">{user.name}</span>
                    </h1>
                    <div className="font-mono text-xs text-[#8a8d98] mt-1">{user.did}</div>
                </div>
                <div className="flex items-center gap-2 px-3 py-2 border border-[#39ff14]/40 bg-[#39ff14]/5">
                    <span className="w-2 h-2 bg-[#39ff14] pulse-dot" />
                    <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#39ff14]">network: live</span>
                </div>
            </div>

            {/* Top tiles */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <StatTile label="Wallet Balance" value={user.balance.toFixed(2)} sub="ENRG tokens" accent="#39ff14" icon={Lightning} />
                <StatTile label="Carbon Credits" value={user.carbon_credits.toFixed(4)} sub="t-CO₂e" accent="#00f0ff" icon={Leaf} />
                <StatTile label="Energy Traded" value={user.energy_traded_kwh.toFixed(1)} sub="kWh lifetime" accent="#FFB000" icon={ChartLineUp} />
                <StatTile label="Network Blocks" value={stats?.transactions ?? 0} sub={`tip ${stats?.transactions ? "0x…" : "genesis"}`} accent="#00f0ff" icon={Cube} />
            </div>

            {/* Live Meter + AI */}
            <div className="grid lg:grid-cols-3 gap-4 mb-6">
                {/* Meter */}
                <div className="lg:col-span-2 bg-[#0f1015] border border-[#00f0ff]/20 p-6 scanlines">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <div className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#8a8d98]">// iot/smart-meter · live</div>
                            <h3 className="font-display text-xl font-bold mt-1">Real-time Energy Flow</h3>
                        </div>
                        <div className="flex items-center gap-2">
                            <Pulse size={16} weight="fill" className="text-[#39ff14]" />
                            <span className="font-mono text-[11px] text-[#39ff14]">5s tick</span>
                        </div>
                    </div>
                    <div className="grid grid-cols-3 gap-3 mb-4">
                        <div className="border border-[#00f0ff]/15 p-3">
                            <div className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#8a8d98] flex items-center gap-1.5">
                                <SunHorizon size={12} weight="fill" className="text-[#FFB000]" /> Solar
                            </div>
                            <div className="font-mono text-lg text-[#FFB000] tabular-nums">
                                {(meter?.instant?.solar_kw ?? 0).toFixed(2)} kW
                            </div>
                        </div>
                        <div className="border border-[#00f0ff]/15 p-3">
                            <div className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#8a8d98] flex items-center gap-1.5">
                                <Wind size={12} weight="fill" className="text-[#00f0ff]" /> Wind
                            </div>
                            <div className="font-mono text-lg text-[#00f0ff] tabular-nums">
                                {(meter?.instant?.wind_kw ?? 0).toFixed(2)} kW
                            </div>
                        </div>
                        <div className="border border-[#00f0ff]/15 p-3">
                            <div className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#8a8d98]">Load</div>
                            <div className="font-mono text-lg text-[#ff3860] tabular-nums">
                                {(meter?.instant?.consumption_kw ?? 0).toFixed(2)} kW
                            </div>
                        </div>
                    </div>
                    <div className="h-56">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={meterSeries}>
                                <defs>
                                    <linearGradient id="solarG" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor="#FFB000" stopOpacity={0.5} />
                                        <stop offset="100%" stopColor="#FFB000" stopOpacity={0} />
                                    </linearGradient>
                                    <linearGradient id="windG" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor="#00F0FF" stopOpacity={0.5} />
                                        <stop offset="100%" stopColor="#00F0FF" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid stroke="rgba(0,240,255,0.06)" />
                                <XAxis dataKey="t" hide />
                                <YAxis stroke="#8a8d98" fontSize={10} tick={{ fontFamily: "JetBrains Mono" }} />
                                <Tooltip contentStyle={tooltipStyle} />
                                <Area type="monotone" dataKey="solar_kw" stroke="#FFB000" fill="url(#solarG)" strokeWidth={2} />
                                <Area type="monotone" dataKey="wind_kw" stroke="#00F0FF" fill="url(#windG)" strokeWidth={2} />
                                <Line type="monotone" dataKey="consumption_kw" stroke="#ff3860" strokeWidth={2} dot={false} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="mt-3 font-mono text-xs text-[#8a8d98]">
                        net flow:{" "}
                        <span className={meter?.net_kw >= 0 ? "text-[#39ff14]" : "text-[#ff3860]"}>
                            {meter?.net_kw >= 0 ? "+" : ""}{(meter?.net_kw ?? 0).toFixed(2)} kW
                        </span>{" "}
                        {meter?.net_kw >= 0 ? "(surplus → eligible to mint)" : "(deficit → buy from market)"}
                    </div>
                </div>

                {/* AI Insights */}
                <div className="bg-[#0f1015] border border-[#00f0ff]/20 p-6 trace-card">
                    <div className="flex items-center justify-between mb-3">
                        <div>
                            <div className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#8a8d98]">// ai/co-pilot</div>
                            <h3 className="font-display text-xl font-bold mt-1">AI Insights</h3>
                        </div>
                        <span className="font-mono text-[10px] text-[#00f0ff]">
                            conf {(insights?.confidence * 100 || 0).toFixed(0)}%
                        </span>
                    </div>
                    <div className="space-y-4">
                        <div>
                            <div className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#8a8d98] mb-1">Optimal Price (24h avg)</div>
                            <div className="font-mono text-2xl text-[#39ff14] tabular-nums">
                                {(insights?.optimal_price ?? 0).toFixed(3)} <span className="text-xs text-[#8a8d98]">ENRG/kWh</span>
                            </div>
                        </div>
                        <GridGauge pct={insights?.grid_load_pct ?? 0} />
                        <div>
                            <div className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#8a8d98] mb-2">Anomalies</div>
                            <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                                {insights?.anomalies?.length ? insights.anomalies.map((a, i) => {
                                    const c = a.level === "alert" ? "#ff3860" : a.level === "warning" ? "#FFB000" : "#00f0ff";
                                    return (
                                        <div key={i} className="border-l-2 pl-3 py-1 text-xs" style={{ borderColor: c }}>
                                            <div className="font-mono uppercase tracking-wider text-[10px]" style={{ color: c }}>{a.level}</div>
                                            <div className="text-[#a8acb8]">{a.message}</div>
                                        </div>
                                    );
                                }) : (
                                    <div className="flex items-center gap-2 text-[#39ff14] text-xs"><CheckCircle size={14} weight="fill" /> All systems nominal.</div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Forecast + Recent + Mix */}
            <div className="grid lg:grid-cols-3 gap-4">
                {/* Forecast */}
                <div className="lg:col-span-2 bg-[#0f1015] border border-[#00f0ff]/20 p-6">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <div className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#8a8d98]">// forecast/24h</div>
                            <h3 className="font-display text-xl font-bold mt-1">Price & Demand Forecast</h3>
                        </div>
                    </div>
                    <div className="h-56">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={forecast}>
                                <CartesianGrid stroke="rgba(0,240,255,0.06)" />
                                <XAxis dataKey="hour" stroke="#8a8d98" fontSize={10} tick={{ fontFamily: "JetBrains Mono" }} />
                                <YAxis yAxisId="l" stroke="#39FF14" fontSize={10} tick={{ fontFamily: "JetBrains Mono" }} />
                                <YAxis yAxisId="r" orientation="right" stroke="#00F0FF" fontSize={10} tick={{ fontFamily: "JetBrains Mono" }} />
                                <Tooltip contentStyle={tooltipStyle} />
                                <Line yAxisId="l" type="monotone" dataKey="price" stroke="#39FF14" strokeWidth={2} dot={false} />
                                <Line yAxisId="r" type="monotone" dataKey="demand" stroke="#00F0FF" strokeWidth={2} strokeDasharray="4 4" dot={false} />
                                <Line yAxisId="r" type="monotone" dataKey="supply" stroke="#FFB000" strokeWidth={2} strokeDasharray="2 2" dot={false} />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-4 font-mono text-[10px] uppercase tracking-[0.2em] text-[#8a8d98]">
                        <span className="flex items-center gap-1.5"><span className="w-3 h-0.5 bg-[#39FF14]" /> price</span>
                        <span className="flex items-center gap-1.5"><span className="w-3 h-0.5 bg-[#00F0FF]" /> demand</span>
                        <span className="flex items-center gap-1.5"><span className="w-3 h-0.5 bg-[#FFB000]" /> supply</span>
                    </div>
                </div>

                {/* Recent activity */}
                <div className="bg-[#0f1015] border border-[#00f0ff]/20 p-6">
                    <div className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#8a8d98]">// recent activity</div>
                    <h3 className="font-display text-xl font-bold mt-1 mb-4">Your Trades</h3>
                    <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                        {recent.length === 0 && (
                            <div className="text-sm text-[#8a8d98] font-mono">No trades yet — head to the marketplace.</div>
                        )}
                        {recent.map((t) => {
                            const isBuyer = t.buyer_id === user.id;
                            return (
                                <div key={t.id} className="border border-[#00f0ff]/15 p-3 hover:border-[#00f0ff]/40 transition">
                                    <div className="flex items-center justify-between mb-1">
                                        <span className={`font-mono text-[10px] uppercase tracking-wider ${isBuyer ? "text-[#FFB000]" : "text-[#39ff14]"}`}>
                                            {isBuyer ? "BUY" : "SELL"} · {t.source}
                                        </span>
                                        <span className="font-mono text-[10px] text-[#8a8d98]">#{t.block_index}</span>
                                    </div>
                                    <div className="font-mono text-sm tabular-nums">
                                        {t.kwh} kWh · {t.total_tokens.toFixed(2)} ENRG
                                    </div>
                                    <div className="font-mono text-[10px] text-[#8a8d98] truncate">
                                        {isBuyer ? `from ${t.seller_name}` : `to ${t.buyer_name}`}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Mix + open offers preview */}
            <div className="grid lg:grid-cols-3 gap-4 mt-6">
                <div className="bg-[#0f1015] border border-[#00f0ff]/20 p-6">
                    <div className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#8a8d98]">// energy mix</div>
                    <h3 className="font-display text-xl font-bold mt-1 mb-4">Source Mix</h3>
                    {sourceMix.length ? (
                        <div className="h-44">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={sourceMix}>
                                    <CartesianGrid stroke="rgba(0,240,255,0.06)" />
                                    <XAxis dataKey="source" stroke="#8a8d98" fontSize={10} tick={{ fontFamily: "JetBrains Mono" }} />
                                    <YAxis stroke="#8a8d98" fontSize={10} tick={{ fontFamily: "JetBrains Mono" }} />
                                    <Tooltip contentStyle={tooltipStyle} />
                                    <Bar dataKey="kwh" fill="#00F0FF" />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    ) : <div className="text-sm text-[#8a8d98] font-mono">Trade to populate.</div>}
                </div>

                <div className="lg:col-span-2 bg-[#0f1015] border border-[#00f0ff]/20 p-6">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <div className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#8a8d98]">// market preview</div>
                            <h3 className="font-display text-xl font-bold mt-1">Top Open Offers</h3>
                        </div>
                        <a href="/marketplace" className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#00f0ff] hover:underline">view all →</a>
                    </div>
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                        {openOffers.slice(0, 6).map((o) => (
                            <div key={o.id} className="grid grid-cols-12 gap-3 items-center border border-[#00f0ff]/15 p-3">
                                <span className={`col-span-2 font-mono text-[10px] uppercase tracking-wider ${o.type === "sell" ? "text-[#39ff14]" : "text-[#FFB000]"}`}>
                                    {o.type}
                                </span>
                                <span className="col-span-3 font-mono text-xs text-white truncate">{o.user_name}</span>
                                <span className="col-span-2 font-mono text-xs text-[#8a8d98]">{o.source}</span>
                                <span className="col-span-2 font-mono text-sm text-white tabular-nums text-right">{o.kwh} kWh</span>
                                <span className="col-span-3 font-mono text-sm text-[#00f0ff] tabular-nums text-right">{o.price_per_token.toFixed(3)} /kWh</span>
                            </div>
                        ))}
                        {!openOffers.length && (
                            <div className="text-sm text-[#8a8d98] font-mono flex items-center gap-2">
                                <WarningOctagon size={14} /> Order book empty.
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
