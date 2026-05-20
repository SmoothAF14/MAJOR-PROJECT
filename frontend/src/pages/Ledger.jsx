import { useEffect, useState } from "react";
import { fetchLedger } from "@/lib/api";
import { Cube, ShieldCheck, ArrowDown, Copy } from "@phosphor-icons/react";
import { toast } from "sonner";

const fmt = (iso) => {
    try { return new Date(iso).toLocaleString(); } catch { return iso; }
};
const short = (h, n = 10) => (h ? `${h.slice(0, n)}…${h.slice(-6)}` : "");

export default function Ledger() {
    const [data, setData] = useState({ blocks: [], chain_valid: true, tip_hash: "0x0" });
    const [filter, setFilter] = useState("");

    useEffect(() => {
        const load = () => fetchLedger().then(setData).catch(() => {});
        load();
        const t = setInterval(load, 8000);
        return () => clearInterval(t);
    }, []);

    const blocks = data.blocks.filter((b) =>
        !filter ||
        b.block_hash.includes(filter) ||
        b.buyer_name.toLowerCase().includes(filter.toLowerCase()) ||
        b.seller_name.toLowerCase().includes(filter.toLowerCase())
    );

    const copy = (t) => {
        navigator.clipboard.writeText(t);
        toast.success("Copied to clipboard");
    };

    return (
        <div className="max-w-[1500px] mx-auto px-6 lg:px-10 py-8">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
                <div>
                    <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#8a8d98]">// chain/ledger</div>
                    <h1 className="font-display text-3xl md:text-4xl font-black tracking-tighter mt-1">Block Explorer</h1>
                    <div className="font-mono text-xs text-[#8a8d98] mt-1">
                        height: <span className="text-white">{data.blocks.length}</span> · chain status:{" "}
                        <span className={data.chain_valid ? "text-[#39ff14]" : "text-[#ff3860]"}>
                            {data.chain_valid ? "valid" : "broken"}
                        </span>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <ShieldCheck size={20} weight="duotone" className="text-[#39ff14]" />
                    <input
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                        data-testid="ledger-search"
                        placeholder="filter hash / name…"
                        className="bg-[#050505] border border-[#00f0ff]/20 focus:border-[#00f0ff] px-3 py-2 font-mono text-xs w-64"
                    />
                </div>
            </div>

            {!blocks.length && (
                <div className="border border-[#00f0ff]/15 bg-[#0f1015] p-10 text-center">
                    <Cube size={32} weight="duotone" className="text-[#00f0ff] mx-auto mb-3" />
                    <div className="font-display text-xl font-bold mb-1">Genesis state</div>
                    <p className="text-sm text-[#8a8d98] font-mono">No blocks yet — execute a trade to mine the first.</p>
                </div>
            )}

            <div className="space-y-3">
                {blocks.map((b, i) => {
                    const cleanish = b.source !== "grid";
                    return (
                        <div key={b.id} className="bg-[#0f1015] border border-[#00f0ff]/20 hover:border-[#00f0ff]/50 transition" data-testid={`block-${b.block_index}`}>
                            <div className="grid md:grid-cols-12 gap-3 p-5">
                                <div className="md:col-span-2 flex items-center gap-3">
                                    <div className="w-12 h-12 grid place-items-center bg-[#00f0ff]/10 border border-[#00f0ff]/30">
                                        <Cube size={20} weight="duotone" className="text-[#00f0ff]" />
                                    </div>
                                    <div>
                                        <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8a8d98]">block</div>
                                        <div className="font-display text-2xl font-black tabular-nums">#{b.block_index}</div>
                                    </div>
                                </div>
                                <div className="md:col-span-3">
                                    <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8a8d98]">parties</div>
                                    <div className="font-mono text-xs mt-1">
                                        <span className="text-[#39ff14]">{b.seller_name}</span>{" "}
                                        <ArrowDown size={10} className="inline -rotate-90" />{" "}
                                        <span className="text-[#FFB000]">{b.buyer_name}</span>
                                    </div>
                                </div>
                                <div className="md:col-span-2">
                                    <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8a8d98]">payload</div>
                                    <div className="font-mono text-sm tabular-nums">
                                        {b.kwh} kWh · <span className="text-[#00f0ff]">{b.source}</span>
                                    </div>
                                    <div className="font-mono text-[11px] text-[#8a8d98] tabular-nums">
                                        {b.total_tokens.toFixed(3)} ENRG @ {b.price_per_token.toFixed(3)}
                                    </div>
                                </div>
                                <div className="md:col-span-2">
                                    <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8a8d98]">co₂ avoided</div>
                                    <div className="font-mono text-sm" style={{ color: cleanish ? "#39ff14" : "#8a8d98" }}>
                                        {b.co2_saved_kg.toFixed(2)} kg
                                    </div>
                                </div>
                                <div className="md:col-span-3">
                                    <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8a8d98]">timestamp</div>
                                    <div className="font-mono text-xs">{fmt(b.created_at)}</div>
                                </div>
                            </div>
                            <div className="border-t border-[#00f0ff]/15 px-5 py-3 grid md:grid-cols-2 gap-3 bg-[#050505]/40">
                                <div>
                                    <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8a8d98]">block hash</span>
                                    <div className="flex items-center gap-2 mt-1">
                                        <span className="hash-chip truncate">{short(b.block_hash, 12)}</span>
                                        <button onClick={() => copy(b.block_hash)} className="text-[#8a8d98] hover:text-[#00f0ff]"><Copy size={12} /></button>
                                    </div>
                                </div>
                                <div>
                                    <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8a8d98]">prev hash</span>
                                    <div className="flex items-center gap-2 mt-1">
                                        <span className="hash-chip truncate">{short(b.prev_hash, 12)}</span>
                                        <button onClick={() => copy(b.prev_hash)} className="text-[#8a8d98] hover:text-[#00f0ff]"><Copy size={12} /></button>
                                    </div>
                                </div>
                            </div>
                            {/* connector to next */}
                            {i < blocks.length - 1 && (
                                <div className="flex justify-start pl-9">
                                    <div className="w-0.5 h-4 bg-[#00f0ff]/30" />
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
