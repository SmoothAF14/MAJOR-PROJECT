import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { getUser } from "@/lib/api";

const AuthContext = createContext(null);
const STORAGE_KEY = "enrg.user";

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    const refresh = useCallback(async () => {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (!stored) {
            setUser(null);
            setLoading(false);
            return;
        }
        try {
            const cached = JSON.parse(stored);
            const fresh = await getUser(cached.id);
            setUser(fresh);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
        } catch {
            localStorage.removeItem(STORAGE_KEY);
            setUser(null);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        refresh();
    }, [refresh]);

    const login = (u) => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(u));
        setUser(u);
    };
    const logout = () => {
        localStorage.removeItem(STORAGE_KEY);
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, loading, login, logout, refresh, setUser }}>
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => useContext(AuthContext);
