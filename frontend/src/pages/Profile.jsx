import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { listTransactions } from "@/lib/api";
import { toast } from "sonner";
import { Copy, IdentificationBadge, Leaf, Lightning, MapPin, Calendar, Cube, ArrowsClockwise } from "@phosphor-icons/react";

export default function Profile() {
    const { user, refresh } = useAuth();
    const [tx, setTx] = useState([]);

    useEffect(() => {
        listTransactions({ user_id: user.id, limit: 50 }).then(setTx).catch(() => {});
    }, [user.id]);

    const copy = (t) => { navigator.clipboard.writeText(t); toast.success("Copied"); };

    return (
        <div className="max-w-[1500px] mx-auto px-6 lg:px-10 py-8">
            <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#8a8d98]">// node/profile</div>
            <h1 className="font-display text-3xl md:text-4xl font-black tracking-tighter mt-1 mb-8">Node Identity</h1>

            <div className="grid lg:grid-cols-3 gap-4 mb-6">
                {/* Identity */}
                <div className="lg:col-span-2 bg-[#0f1015] border border-[#00f0ff]/20 p-6 trace-card">
                    <div className="flex items-start gap-4">
                        <div className="w-16 h-16 grid place-items-center bg-[#00f0ff]/10 border border-[#00f0ff]/30">
                            <IdentificationBadge size={28} weight="duotone" className="text-[#00f0ff]" />
                        </div>
                        <div className="flex-1">
                            <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#8a8d98]">{user.role}</div>
                            <div className="font-display text-3xl font-black tracking-tighter mt-1">{user.name}</div>
                            <div className="flex flex-wrap gap-4 mt-3 text-xs font-mono text-[#a8acb8]">
                                <span className="flex items-center gap-1.5"><MapPin size={12} weight="fill" className="text-[#FFB000]" /> {user.location}</span>
                                <span className="flex items-center gap-1.5"><Calendar size={12} weight="fill" className="text-[#39ff14]" /> joined {new Date(user.created_at).toLocaleDateString()}</span>
                            </div>
                        </div>
                        <button onClick={refresh} className="p-2 border border-[#00f0ff]/20 hover:border-[#00f0ff]/60 text-[#8a8d98] hover:text-[#00f0ff]" title="Refresh" data-testid="profile-refresh">
                            <ArrowsClockwise size={14} weight="bold" />
                        </button>
                    </div>
                    <div className="mt-6 pt-6 border-t border-[#00f0ff]/10">
                        <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#8a8d98]">decentralized identifier</div>
                        <div className="flex items-center gap-2 mt-1">
                            <span className="hash-chip" data-testid="did-display">{user.did}</span>
                            <button onClick={() => copy(user.did)} className="text-[#8a8d98] hover:text-[#00f0ff]"><Copy size={12} /></button>
                        </div>
                        <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#8a8d98] mt-4">user id</div>
                        <div className="flex items-center gap-2 mt-1">
                            <span className="hash-chip">{user.id}</span>
                            <button onClick={() => copy(user.id)} className="text-[#8a8d98] hover:text-[#00f0ff]"><Copy size={12} /></button>
                        </div>
                    </div>
                </div>

                {/* Wallet */}
                <div className="bg-[#0f1015] border border-[#00f0ff]/20 p-6 scanlines">
                    <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#8a8d98]">// wallet</div>
                    <h3 className="font-display text-xl font-bold mt-1 mb-4">Holdings</h3>
                    <div className="space-y-4">
                        <div>
                            <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.22em] text-[#8a8d98]">
                                <Lightning size={12} weight="fill" className="text-[#39ff14]" /> ENRG balance
                            </div>
                            <div className="font-display text-4xl font-black text-[#39ff14] tabular-nums neon-text-green mt-1">
                                {user.balance.toFixed(2)}
                            </div>
                            <div className="font-mono text-[10px] text-[#8a8d98]">≈ {user.balance.toFixed(0)} kWh of energy</div>
                        </div>
                        <div>
                            <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.22em] text-[#8a8d98]">
                                <Leaf size={12} weight="fill" className="text-[#00f0ff]" /> carbon credits
                            </div>
                            <div className="font-display text-2xl font-bold text-[#00f0ff] tabular-nums mt-1">
                                {user.carbon_credits.toFixed(4)} <span className="text-xs text-[#8a8d98]">t-CO₂e</span>
                            </div>
                        </div>
                        <div>
                            <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.22em] text-[#8a8d98]">
                                <Cube size={12} weight="fill" className="text-[#FFB000]" /> energy traded
                            </div>
                            <div className="font-display text-2xl font-bold text-[#FFB000] tabular-nums mt-1">
                                {user.energy_traded_kwh.toFixed(2)} <span className="text-xs text-[#8a8d98]">kWh</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* History */}
            <div className="bg-[#0f1015] border border-[#00f0ff]/20 p-6">
                <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#8a8d98]">// activity history</div>
                <h3 className="font-display text-xl font-bold mt-1 mb-4">All Trades</h3>
                {tx.length === 0 ? (
                    <div className="text-sm text-[#8a8d98] font-mono">No trades yet — visit the marketplace.</div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full font-mono text-xs">
                            <thead>
                                <tr className="text-[10px] uppercase tracking-[0.22em] text-[#8a8d98] border-b border-[#00f0ff]/15">
                                    <th className="text-left py-2 px-2">block</th>
                                    <th className="text-left py-2 px-2">side</th>
                                    <th className="text-left py-2 px-2">counterparty</th>
                                    <th className="text-left py-2 px-2">source</th>
                                    <th className="text-right py-2 px-2">kWh</th>
                                    <th className="text-right py-2 px-2">price</th>
                                    <th className="text-right py-2 px-2">total</th>
                                    <th className="text-left py-2 px-2">when</th>
                                </tr>
                            </thead>
                            <tbody>
                                {tx.map((t) => {
                                    const isBuyer = t.buyer_id === user.id;
                                    return (
                                        <tr key={t.id} className="border-b border-[#00f0ff]/5 hover:bg-[#00f0ff]/[0.03]">
                                            <td className="py-2.5 px-2 tabular-nums">#{t.block_index}</td>
                                            <td className="py-2.5 px-2">
                                                <span className={isBuyer ? "text-[#FFB000]" : "text-[#39ff14]"}>
                                                    {isBuyer ? "BUY" : "SELL"}
                                                </span>
                                            </td>
                                            <td className="py-2.5 px-2 text-white truncate max-w-[180px]">
                                                {isBuyer ? t.seller_name : t.buyer_name}
                                            </td>
                                            <td className="py-2.5 px-2 text-[#00f0ff]">{t.source}</td>
                                            <td className="py-2.5 px-2 tabular-nums text-right">{t.kwh}</td>
                                            <td className="py-2.5 px-2 tabular-nums text-right">{t.price_per_token.toFixed(3)}</td>
                                            <td className="py-2.5 px-2 tabular-nums text-right text-[#39ff14]">{t.total_tokens.toFixed(2)}</td>
                                            <td className="py-2.5 px-2 text-[#8a8d98]">{new Date(t.created_at).toLocaleString()}</td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
