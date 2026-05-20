import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { demoLogin } from "@/lib/api";
import { toast } from "sonner";
import { Lightning, SunHorizon, House, ArrowRight } from "@phosphor-icons/react";

const PRESETS = [
    { name: "Aurora Solar Co-op", role: "prosumer", location: "Berlin, DE" },
    { name: "WindCrest Farm", role: "prosumer", location: "Aberdeen, UK" },
    { name: "Nova District Homes", role: "consumer", location: "Lyon, FR" },
    { name: "Orbit Logistics EV", role: "consumer", location: "Rotterdam, NL" },
];

export default function Login() {
    const { login } = useAuth();
    const nav = useNavigate();
    const [name, setName] = useState("");
    const [role, setRole] = useState("prosumer");
    const [location, setLocation] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const submit = async (e) => {
        e?.preventDefault();
        if (!name.trim()) {
            toast.error("Please enter a node name");
            return;
        }
        setSubmitting(true);
        try {
            const u = await demoLogin({ name: name.trim(), role, location: location.trim() || "Distributed Grid" });
            login(u);
            toast.success(`Welcome ${u.name} — node online`);
            nav("/dashboard");
        } catch (err) {
            const detail = err?.response?.data?.detail;
            if (detail) {
                toast.error(detail);
            } else if (!err?.response) {
                toast.error("Backend unreachable (expected at http://localhost:8001)");
            } else {
                toast.error("Login failed");
            }
        } finally {
            setSubmitting(false);
        }
    };

    const applyPreset = (p) => {
        setName(p.name);
        setRole(p.role);
        setLocation(p.location);
    };

    return (
        <div className="min-h-screen bg-[#050505] text-white relative overflow-hidden">
            <div className="absolute inset-0 bg-grid opacity-30" />
            <div className="absolute inset-0 bg-radial-glow" />

            <div className="relative min-h-screen grid md:grid-cols-2">
                {/* Left visual */}
                <div className="hidden md:flex flex-col justify-between p-12 border-r border-[#00f0ff]/10">
                    <Link to="/" className="flex items-center gap-2" data-testid="login-brand-link">
                        <div className="w-8 h-8 grid place-items-center bg-[#00f0ff]/10 border border-[#00f0ff]/30">
                            <Lightning size={18} weight="fill" className="text-[#00f0ff]" />
                        </div>
                        <div className="font-display font-black tracking-tight text-lg">
                            ENRG<span className="text-[#00f0ff]">.</span>NET
                        </div>
                    </Link>

                    <div>
                        <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#00f0ff] mb-4">// node provisioning</div>
                        <h1 className="font-display font-black text-5xl lg:text-6xl tracking-tighter leading-[0.95]">
                            One key.<br />
                            One identity.<br />
                            <span className="text-[#39ff14] neon-text-green">A grid you own.</span>
                        </h1>
                        <p className="mt-8 text-[#a8acb8] max-w-md leading-relaxed">
                            Each demo node is provisioned with a unique decentralized identifier (did:enrg:*) and seeded
                            with 1,000 ENRG tokens to start trading immediately.
                        </p>
                    </div>

                    <div className="space-y-2 font-mono text-xs">
                        <div className="text-[10px] uppercase tracking-[0.25em] text-[#8a8d98]">// quick start</div>
                        {PRESETS.map((p, i) => (
                            <button
                                key={p.name}
                                onClick={() => applyPreset(p)}
                                data-testid={`preset-${i}`}
                                className="block w-full text-left px-3 py-2 border border-[#00f0ff]/15 hover:border-[#00f0ff]/50 hover:bg-[#00f0ff]/5 transition"
                            >
                                <span className={p.role === "prosumer" ? "text-[#39ff14]" : "text-[#FFB000]"}>
                                    [{p.role}]
                                </span>{" "}
                                <span className="text-white">{p.name}</span>
                                <span className="text-[#8a8d98]"> — {p.location}</span>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Right form */}
                <div className="flex items-center justify-center p-6 md:p-12">
                    <motion.form
                        onSubmit={submit}
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6 }}
                        className="trace-card w-full max-w-md p-8 md:p-10 scanlines"
                    >
                        <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#8a8d98] mb-2">// auth/demo</div>
                        <h2 className="font-display text-3xl md:text-4xl font-black tracking-tighter mb-1">Enter the network.</h2>
                        <p className="text-sm text-[#a8acb8] mb-8">No password. No KYC. Just a node identity.</p>

                        <label className="block text-[10px] font-mono uppercase tracking-[0.22em] text-[#8a8d98] mb-2">Node Name</label>
                        <input
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            data-testid="login-name-input"
                            placeholder="e.g. Mira's Rooftop"
                            className="w-full bg-[#050505] border border-[#00f0ff]/20 focus:border-[#00f0ff] focus:ring-2 focus:ring-[#00f0ff]/30 px-4 py-3 font-mono text-sm transition"
                        />

                        <label className="block text-[10px] font-mono uppercase tracking-[0.22em] text-[#8a8d98] mt-6 mb-2">Role</label>
                        <div className="grid grid-cols-2 gap-3">
                            <button
                                type="button"
                                onClick={() => setRole("prosumer")}
                                data-testid="role-prosumer"
                                className={`p-4 border text-left transition ${
                                    role === "prosumer"
                                        ? "border-[#39ff14] bg-[#39ff14]/10"
                                        : "border-[#00f0ff]/20 hover:border-[#00f0ff]/40"
                                }`}
                            >
                                <SunHorizon size={22} weight="duotone" className={role === "prosumer" ? "text-[#39ff14]" : "text-[#8a8d98]"} />
                                <div className="font-display font-bold mt-2">Prosumer</div>
                                <div className="text-[10px] font-mono text-[#8a8d98] mt-1">produces + sells</div>
                            </button>
                            <button
                                type="button"
                                onClick={() => setRole("consumer")}
                                data-testid="role-consumer"
                                className={`p-4 border text-left transition ${
                                    role === "consumer"
                                        ? "border-[#FFB000] bg-[#FFB000]/10"
                                        : "border-[#00f0ff]/20 hover:border-[#00f0ff]/40"
                                }`}
                            >
                                <House size={22} weight="duotone" className={role === "consumer" ? "text-[#FFB000]" : "text-[#8a8d98]"} />
                                <div className="font-display font-bold mt-2">Consumer</div>
                                <div className="text-[10px] font-mono text-[#8a8d98] mt-1">buys + uses</div>
                            </button>
                        </div>

                        <label className="block text-[10px] font-mono uppercase tracking-[0.22em] text-[#8a8d98] mt-6 mb-2">Location</label>
                        <input
                            value={location}
                            onChange={(e) => setLocation(e.target.value)}
                            data-testid="login-location-input"
                            placeholder="optional · e.g. Lisbon, PT"
                            className="w-full bg-[#050505] border border-[#00f0ff]/20 focus:border-[#00f0ff] focus:ring-2 focus:ring-[#00f0ff]/30 px-4 py-3 font-mono text-sm transition"
                        />

                        <button
                            type="submit"
                            disabled={submitting}
                            data-testid="login-submit-btn"
                            className="mt-8 w-full px-6 py-4 bg-[#00f0ff] text-[#050505] font-mono text-sm uppercase tracking-[0.22em] font-bold hover:bg-[#39ff14] transition shadow-[0_0_24px_rgba(0,240,255,0.4)] disabled:opacity-60 flex items-center justify-center gap-3"
                        >
                            {submitting ? "Provisioning…" : (<>Provision Node <ArrowRight size={16} weight="bold" /></>)}
                        </button>

                        <div className="mt-6 text-[10px] font-mono text-[#8a8d98] uppercase tracking-[0.22em] text-center">
                            seeded balance: <span className="text-[#39ff14]">1000 ENRG</span> · 1 ENRG = 1 kWh
                        </div>
                    </motion.form>
                </div>
            </div>
        </div>
    );
}
