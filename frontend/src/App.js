import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import Landing from "@/pages/Landing";
import Login from "@/pages/Login";
import Dashboard from "@/pages/Dashboard";
import Marketplace from "@/pages/Marketplace";
import Ledger from "@/pages/Ledger";
import Profile from "@/pages/Profile";
import AppShell from "@/components/AppShell";

function Protected({ children }) {
    const { user, loading } = useAuth();
    if (loading) return null;
    if (!user) return <Navigate to="/login" replace />;
    return children;
}

export default function App() {
    return (
        <div className="App">
            <AuthProvider>
                <BrowserRouter>
                    <Routes>
                        <Route path="/" element={<Landing />} />
                        <Route path="/login" element={<Login />} />
                        <Route element={<Protected><AppShell /></Protected>}>
                            <Route path="/dashboard" element={<Dashboard />} />
                            <Route path="/marketplace" element={<Marketplace />} />
                            <Route path="/ledger" element={<Ledger />} />
                            <Route path="/profile" element={<Profile />} />
                        </Route>
                    </Routes>
                </BrowserRouter>
            </AuthProvider>
            <Toaster theme="dark" position="top-right" />
        </div>
    );
}
