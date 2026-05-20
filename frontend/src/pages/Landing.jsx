import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { fetchStats } from "@/lib/api";
import {
    Lightning, SunHorizon, Wind, Drop, ChartLineUp,
    ShieldCheck, Cpu, Cube, ArrowRight, GlobeHemisphereWest,
} from "@phosphor-icons/react";

const HERO_IMG = "https://static.prod-images.emergentagent.com/jobs/e52a725c-644e-47a5-aced-875573cf9b7b/images/601e02ce92a49dbfcc2665923b893be6f67ac45806fc04f8a36bf527af110196.png";

const SDGS = [
    { code: "SDG 7", title: "Affordable & Clean Energy", color: "#FFB000" },
    { code: "SDG 11", title: "Sustainable Cities", color: "#00F0FF" },
    { code: "SDG 13", title: "Climate Action", color: "#39FF14" },
];

const HOW = [
    { icon: SunHorizon, title: "Generate", body: "Prosumers' solar/wind/hydro production is captured by IoT smart meters in real-time." },
    { icon: Cube, title: "Tokenize", body: "Every kWh of clean output mints 1 ENRG token, signed and recorded on-chain." },
    { icon: Lightning, title: "Trade P2P", body: "Smart contracts match buy/sell offers and settle instantly — no utility middlemen." },
    { icon: ChartLineUp, title: "Optimize", body: "Onboard AI predicts demand, suggests pricing, and flags grid anomalies." },
];

const FEATURES = [
    { icon: ShieldCheck, label: "Decentralized ID", body: "did:enrg identifiers replace centralized accounts; sovereign keys, no leaks." },
    { icon: Cpu, label: "AI-Native", body: "Demand forecasting, load balancing, and anomaly detection baked into the trading floor." },
    { icon: GlobeHemisphereWest, label: "Carbon-Linked", body: "Each clean-source trade mints fractional carbon credits — interoperable with ESG markets." },
];

function Stat({ label, value, suffix }) {
    return (
        <div className="border border-[#00f0ff]/15 bg-[#0f1015]/50 p-6">
            <div className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#8a8d98]">{label}</div>
            <div className="font-display text-3xl md:text-4xl mt-2 tabular-nums text-white">
                {value}
                <span className="text-[#00f0ff] text-xl ml-1">{suffix}</span>
            </div>
        </div>
    );
}

export default function Landing() {
    const [stats, setStats] = useState({ users: 0, transactions: 0, kwh_traded: 0, co2_saved_kg: 0 });
    useEffect(() => { fetchStats().then(setStats).catch(() => {}); }, []);

    return (
        <div className="min-h-screen bg-[#050505] text-white">
            {/* HEADER */}
            <header className="fixed top-0 inset-x-0 z-40 backdrop-blur-xl bg-[#050505]/70 border-b border-[#00f0ff]/10">
                <div className="max-w-[1500px] mx-auto px-6 lg:px-10 h-16 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 grid place-items-center bg-[#00f0ff]/10 border border-[#00f0ff]/30">
                            <Lightning size={18} weight="fill" className="text-[#00f0ff]" />
                        </div>
                        <div className="font-display font-black tracking-tight text-lg">ENRG<span className="text-[#00f0ff]">.</span>NET</div>
                    </div>
                    <nav className="hidden md:flex items-center gap-7 text-xs font-mono uppercase tracking-[0.18em] text-[#8a8d98]">
                        <a href="#how" className="hover:text-white transition">Protocol</a>
                        <a href="#features" className="hover:text-white transition">Features</a>
                        <a href="#sdg" className="hover:text-white transition">Impact</a>
                    </nav>
                    <Link
                        to="/login"
                        data-testid="header-launch-btn"
                        className="px-4 py-2 bg-[#00f0ff] text-[#050505] font-mono text-xs uppercase tracking-[0.18em] font-bold hover:bg-[#39ff14] transition shadow-[0_0_18px_rgba(0,240,255,0.4)]"
                    >
                        Launch Demo
                    </Link>
                </div>
            </header>

            {/* HERO */}
            <section className="relative pt-32 pb-24 md:pt-44 md:pb-32 overflow-hidden">
                <div className="absolute inset-0">
                    <img src={HERO_IMG} alt="" className="w-full h-full object-cover opacity-40" />
                    <div className="absolute inset-0 bg-gradient-to-b from-[#050505]/60 via-[#050505]/80 to-[#050505]" />
                    <div className="absolute inset-0 bg-grid opacity-50" />
                </div>
                <div className="relative max-w-[1500px] mx-auto px-6 lg:px-10 grid md:grid-cols-12 gap-10">
                    <div className="md:col-span-8">
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.7 }}
                            className="inline-flex items-center gap-2 mb-8 px-3 py-1.5 border border-[#39ff14]/30 bg-[#39ff14]/5"
                        >
                            <span className="w-2 h-2 bg-[#39ff14] pulse-dot" />
                            <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#39ff14]">
                                Live Demo Network · Block #{stats.transactions || 0}
                            </span>
                        </motion.div>
                        <motion.h1
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.7, delay: 0.1 }}
                            className="font-display text-5xl sm:text-6xl lg:text-7xl font-black leading-[0.95] tracking-tighter"
                        >
                            Trade the<br />
                            <span className="text-[#00f0ff] neon-text">Sun</span>,{" "}
                            <span className="text-[#39ff14] neon-text-green">Wind</span><br />
                            & every <em className="not-italic underline decoration-[#00f0ff] decoration-[3px] underline-offset-8">free electron</em>.
                        </motion.h1>
                        <motion.p
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: 0.7, delay: 0.3 }}
                            className="mt-8 max-w-2xl text-base md:text-lg text-[#a8acb8] leading-relaxed"
                        >
                            ENRG.NET is a peer-to-peer marketplace where prosumers tokenize surplus renewable energy
                            and trade directly with consumers. Smart contracts settle instantly. AI optimizes prices.
                            The grid stays balanced. Utilities stay out.
                        </motion.p>
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: 0.7, delay: 0.5 }}
                            className="mt-10 flex flex-wrap items-center gap-4"
                        >
                            <Link
                                to="/login"
                                data-testid="hero-cta-launch"
                                className="group px-7 py-4 bg-[#00f0ff] text-[#050505] font-mono text-sm uppercase tracking-[0.2em] font-bold hover:bg-[#39ff14] transition-all shadow-[0_0_28px_rgba(0,240,255,0.5)] flex items-center gap-3"
                            >
                                Enter the Trading Floor
                                <ArrowRight size={18} weight="bold" className="group-hover:translate-x-1 transition" />
                            </Link>
                            <a
                                href="#how"
                                className="px-7 py-4 border border-[#00f0ff]/40 text-[#00f0ff] font-mono text-sm uppercase tracking-[0.2em] hover:bg-[#00f0ff]/10 transition"
                            >
                                How It Works
                            </a>
                        </motion.div>
                    </div>

                    {/* Floating spec card */}
                    <motion.div
                        initial={{ opacity: 0, x: 30 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.8, delay: 0.4 }}
                        className="md:col-span-4 self-end"
                    >
                        <div className="trace-card p-6 scanlines">
                            <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#8a8d98] mb-3">// PROTOCOL/SPEC</div>
                            <div className="space-y-3 font-mono text-xs">
                                <div className="flex justify-between"><span className="text-[#8a8d98]">unit</span><span className="text-white">1 ENRG = 1 kWh</span></div>
                                <div className="flex justify-between"><span className="text-[#8a8d98]">consensus</span><span className="text-white">PoEnergy (sim.)</span></div>
                                <div className="flex justify-between"><span className="text-[#8a8d98]">settlement</span><span className="text-[#39ff14]">instant</span></div>
                                <div className="flex justify-between"><span className="text-[#8a8d98]">identity</span><span className="text-[#00f0ff]">did:enrg:*</span></div>
                                <div className="flex justify-between"><span className="text-[#8a8d98]">oracle</span><span className="text-white">IoT smart-meter</span></div>
                                <div className="flex justify-between"><span className="text-[#8a8d98]">co2 / kWh</span><span className="text-[#39ff14]">0.4 kg avoided</span></div>
                            </div>
                        </div>
                    </motion.div>
                </div>
            </section>

            {/* MARQUEE */}
            <div className="border-y border-[#00f0ff]/10 bg-[#0f1015] overflow-hidden">
                <div className="flex marquee-track whitespace-nowrap py-4 gap-12 font-mono text-xs uppercase tracking-[0.22em] text-[#8a8d98]">
                    {[...Array(2)].flatMap((_, i) =>
                        ["// peer-to-peer", "// no utility", "// smart-contract settled", "// IoT-verified", "// AI-priced", "// did-authenticated", "// carbon-linked", "// grid-aware"]
                            .map((s, j) => <span key={`${i}-${j}`}>{s}</span>)
                    )}
                </div>
            </div>

            {/* STATS */}
            <section className="max-w-[1500px] mx-auto px-6 lg:px-10 py-20 grid grid-cols-2 md:grid-cols-4 gap-4">
                <Stat label="Active Nodes" value={stats.users} suffix="" />
                <Stat label="kWh Traded" value={stats.kwh_traded.toFixed(0)} suffix="kWh" />
                <Stat label="Blocks Mined" value={stats.transactions} suffix="" />
                <Stat label="CO₂ Avoided" value={stats.co2_saved_kg.toFixed(1)} suffix="kg" />
            </section>

            {/* HOW IT WORKS */}
            <section id="how" className="section bg-[#0f1015] border-y border-[#00f0ff]/10">
                <div className="max-w-[1500px] mx-auto">
                    <div className="grid md:grid-cols-12 gap-8 mb-16">
                        <div className="md:col-span-5">
                            <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#00f0ff] mb-3">// 01 / Protocol</div>
                            <h2 className="font-display text-4xl md:text-5xl font-black tracking-tighter leading-none">
                                From <span className="text-[#FFB000]">photon</span> to <span className="text-[#00f0ff]">block</span> in milliseconds.
                            </h2>
                        </div>
                        <p className="md:col-span-6 md:col-start-7 text-[#a8acb8] text-base md:text-lg leading-relaxed self-end">
                            Four layers turn rooftop solar into on-chain liquidity. Each layer is composable, swappable,
                            and monitored end-to-end by the same network it powers.
                        </p>
                    </div>
                    <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
                        {HOW.map((h, i) => (
                            <motion.div
                                key={h.title}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.5, delay: i * 0.08 }}
                                className="bg-[#050505] border border-[#00f0ff]/20 p-7 hover:border-[#00f0ff]/60 hover:-translate-y-1 transition-all duration-300"
                            >
                                <div className="flex items-center justify-between mb-6">
                                    <h.icon size={28} weight="duotone" className="text-[#00f0ff]" />
                                    <span className="font-mono text-[10px] text-[#8a8d98]">0{i + 1}</span>
                                </div>
                                <div className="font-display font-bold text-xl mb-2">{h.title}</div>
                                <p className="text-sm text-[#a8acb8] leading-relaxed">{h.body}</p>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* FEATURES BENTO */}
            <section id="features" className="section">
                <div className="max-w-[1500px] mx-auto">
                    <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#00f0ff] mb-3">// 02 / Capabilities</div>
                    <h2 className="font-display text-4xl md:text-5xl font-black tracking-tighter leading-none mb-14 max-w-3xl">
                        A trading floor that <em className="not-italic text-[#39ff14]">thinks</em>, settles, and proves itself.
                    </h2>
                    <div className="grid md:grid-cols-12 gap-4">
                        {/* Big card */}
                        <div className="md:col-span-7 bg-[#0f1015] border border-[#00f0ff]/20 p-10 relative overflow-hidden min-h-[360px]">
                            <div className="absolute inset-0 bg-grid-dense opacity-40" />
                            <div className="relative">
                                <ChartLineUp size={36} weight="duotone" className="text-[#39ff14] mb-6" />
                                <h3 className="font-display text-3xl font-bold mb-4">Live order book + AI co-pilot.</h3>
                                <p className="text-[#a8acb8] max-w-md leading-relaxed">
                                    Watch the marketplace breathe in real time. The same neural model that forecasts demand
                                    suggests your next move — undercut a stale offer, hedge for the evening peak, route surplus
                                    to a hungry EV cluster.
                                </p>
                            </div>
                            <div className="absolute bottom-6 right-6 flex gap-1 opacity-90">
                                {[12, 28, 18, 38, 24, 44, 30, 50, 36, 58].map((h, i) => (
                                    <div key={i} className="w-2 bg-[#00f0ff]/40" style={{ height: `${h}px` }} />
                                ))}
                            </div>
                        </div>
                        <div className="md:col-span-5 grid grid-cols-1 gap-4">
                            {FEATURES.map((f) => (
                                <div key={f.label} className="bg-[#0f1015] border border-[#00f0ff]/20 p-6 hover:border-[#00f0ff]/60 transition">
                                    <div className="flex items-center gap-3 mb-2">
                                        <f.icon size={22} weight="duotone" className="text-[#00f0ff]" />
                                        <div className="font-display font-bold text-lg">{f.label}</div>
                                    </div>
                                    <p className="text-sm text-[#a8acb8] leading-relaxed">{f.body}</p>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Energy sources strip */}
                    <div className="grid grid-cols-3 gap-4 mt-4">
                        {[
                            { icon: SunHorizon, name: "Solar", note: "rooftop + farms" },
                            { icon: Wind, name: "Wind", note: "on/offshore" },
                            { icon: Drop, name: "Hydro", note: "micro + run-of-river" },
                        ].map((s) => (
                            <div key={s.name} className="bg-[#0f1015] border border-[#00f0ff]/20 p-6 flex items-center gap-4">
                                <s.icon size={26} weight="duotone" className="text-[#FFB000]" />
                                <div>
                                    <div className="font-display font-bold">{s.name}</div>
                                    <div className="text-xs font-mono text-[#8a8d98]">{s.note}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* SDG */}
            <section id="sdg" className="section bg-[#0f1015] border-y border-[#00f0ff]/10">
                <div className="max-w-[1500px] mx-auto grid md:grid-cols-12 gap-10">
                    <div className="md:col-span-5">
                        <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#39ff14] mb-3">// 03 / Mandate</div>
                        <h2 className="font-display text-4xl md:text-5xl font-black tracking-tighter leading-none">
                            Built around the UN Sustainable Development Goals.
                        </h2>
                        <p className="text-[#a8acb8] mt-6 leading-relaxed">
                            Decentralizing the grid is not an abstract goal. It maps directly to three of the most
                            urgent SDGs — and the ENRG protocol turns each one into a measurable, on-chain outcome.
                        </p>
                    </div>
                    <div className="md:col-span-7 space-y-3">
                        {SDGS.map((s, i) => (
                            <div key={s.code} className="border border-[#00f0ff]/20 bg-[#050505] p-6 flex items-center gap-6 hover:border-[#00f0ff]/60 transition">
                                <div className="font-display font-black text-3xl tabular-nums" style={{ color: s.color }}>0{i + 7}</div>
                                <div className="flex-1">
                                    <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#8a8d98]">{s.code}</div>
                                    <div className="font-display text-xl font-bold mt-1">{s.title}</div>
                                </div>
                                <ArrowRight size={20} weight="bold" className="text-[#00f0ff]" />
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* CTA */}
            <section className="section text-center relative overflow-hidden">
                <div className="absolute inset-0 bg-radial-glow" />
                <div className="relative max-w-3xl mx-auto">
                    <h2 className="font-display text-5xl md:text-6xl font-black tracking-tighter leading-none">
                        Plug in. <span className="text-[#00f0ff]">Power up.</span>
                    </h2>
                    <p className="text-[#a8acb8] text-lg mt-6 mb-10">
                        Spin up a demo node in seconds. 1,000 ENRG seeded. Orders, blocks, and AI insights are live.
                    </p>
                    <Link
                        to="/login"
                        data-testid="cta-bottom-launch"
                        className="inline-flex items-center gap-3 px-8 py-4 bg-[#00f0ff] text-[#050505] font-mono text-sm uppercase tracking-[0.22em] font-bold hover:bg-[#39ff14] transition shadow-[0_0_30px_rgba(0,240,255,0.5)]"
                    >
                        Launch Demo Node <ArrowRight size={18} weight="bold" />
                    </Link>
                </div>
            </section>

            {/* FOOTER */}
            <footer className="border-t border-[#00f0ff]/10 py-10">
                <div className="max-w-[1500px] mx-auto px-6 lg:px-10 flex flex-col md:flex-row items-center justify-between gap-4 text-xs font-mono text-[#8a8d98]">
                    <div>© ENRG.NET — A demonstration of decentralized energy markets.</div>
                    <div className="flex gap-6 uppercase tracking-[0.22em]">
                        <span>v0.1.0-demo</span>
                        <span className="text-[#39ff14]">network: live</span>
                    </div>
                </div>
            </footer>
        </div>
    );
}
