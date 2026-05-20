import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Lightning, Storefront, Cube, UserCircle, SignOut, ChartLineUp } from "@phosphor-icons/react";

const NAV = [
    { to: "/dashboard", label: "Dashboard", icon: ChartLineUp },
    { to: "/marketplace", label: "Marketplace", icon: Storefront },
    { to: "/ledger", label: "Ledger", icon: Cube },
    { to: "/profile", label: "Profile", icon: UserCircle },
];

export default function AppShell() {
    const { user, logout } = useAuth();
    const nav = useNavigate();
    return (
        <div className="min-h-screen bg-[#050505] text-white">
            <header className="sticky top-0 z-40 backdrop-blur-xl bg-[#050505]/70 border-b border-[#00f0ff]/10">
                <div className="max-w-[1500px] mx-auto px-6 lg:px-10 h-16 flex items-center justify-between gap-6">
                    <Link to="/" className="flex items-center gap-2 group" data-testid="brand-link">
                        <div className="w-8 h-8 grid place-items-center bg-[#00f0ff]/10 border border-[#00f0ff]/30 group-hover:bg-[#00f0ff]/20 transition">
                            <Lightning size={18} weight="fill" className="text-[#00f0ff]" />
                        </div>
                        <div className="font-display font-black tracking-tight text-lg leading-none">
                            ENRG<span className="text-[#00f0ff]">.</span>NET
                        </div>
                    </Link>
                    <nav className="hidden md:flex items-center gap-1">
                        {NAV.map((n) => (
                            <NavLink
                                key={n.to}
                                to={n.to}
                                data-testid={`nav-${n.label.toLowerCase()}`}
                                className={({ isActive }) =>
                                    `px-3 py-2 text-xs font-mono uppercase tracking-[0.18em] flex items-center gap-2 transition ${
                                        isActive
                                            ? "text-[#00f0ff] bg-[#00f0ff]/10 border border-[#00f0ff]/30"
                                            : "text-[#8a8d98] hover:text-white border border-transparent"
                                    }`
                                }
                            >
                                <n.icon size={14} weight="bold" />
                                {n.label}
                            </NavLink>
                        ))}
                    </nav>
                    <div className="flex items-center gap-3">
                        <div className="hidden sm:flex flex-col items-end leading-tight" data-testid="balance-display">
                            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#8a8d98]">Balance</span>
                            <span className="font-mono text-[#39ff14] text-sm">
                                {user.balance.toFixed(2)} ENRG
                            </span>
                        </div>
                        <div className="hidden lg:flex flex-col items-end leading-tight">
                            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#8a8d98]">{user.role}</span>
                            <span className="font-mono text-xs">{user.name}</span>
                        </div>
                        <button
                            data-testid="logout-btn"
                            onClick={() => { logout(); nav("/"); }}
                            className="p-2 border border-[#00f0ff]/20 hover:border-[#ff3860] hover:text-[#ff3860] text-[#8a8d98] transition"
                            title="Logout"
                        >
                            <SignOut size={16} weight="bold" />
                        </button>
                    </div>
                </div>
                <div className="md:hidden border-t border-[#00f0ff]/10 px-3 py-2 flex gap-1 overflow-x-auto">
                    {NAV.map((n) => (
                        <NavLink
                            key={n.to}
                            to={n.to}
                            className={({ isActive }) =>
                                `px-3 py-1.5 text-[11px] font-mono uppercase tracking-wider whitespace-nowrap ${
                                    isActive ? "text-[#00f0ff] bg-[#00f0ff]/10" : "text-[#8a8d98]"
                                }`
                            }
                        >
                            {n.label}
                        </NavLink>
                    ))}
                </div>
            </header>
            <main>
                <Outlet />
            </main>
        </div>
    );
}
