import { createContext, useContext, useState, useEffect } from "react";
import apiRequest from "../services/api.js";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [currentUser, setCurrentUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const storedUser = localStorage.getItem('currentUser');
        if (storedUser) {
            try {
                setCurrentUser(JSON.parse(storedUser));
            } catch (error) {
                console.error('Failed to parse currentUser from localStorage:', error);
                localStorage.removeItem('currentUser');
            }
        }
        setLoading(false);
    }, []);

    // Keep presence alive with subtle heartbeat every 2 minutes while active
    useEffect(() => {
        if (!currentUser) return;
        const interval = setInterval(() => {
            apiRequest('/auth/heartbeat', { method: 'POST' }).catch(() => {});
        }, 2 * 60 * 1000);
        return () => clearInterval(interval);
    }, [currentUser]);

    function saveSession(data) {
        const userPayload = data?.user ?? data;
        const token = data?.token ?? userPayload?.token ?? null;
        const { token: _ignoredToken, ...user } = userPayload;

        if (token) {
            localStorage.setItem('token', token);
        }

        localStorage.setItem('currentUser', JSON.stringify(user));
        setCurrentUser(user);
    }

    async function signup(formData) {
        const data = await apiRequest('/auth/signup', {
            method: 'POST',
            body: JSON.stringify(formData),
        });
        saveSession(data);
    }

    async function signin(formData) {
        const data = await apiRequest('/auth/signin', {
            method: 'POST',
            body: JSON.stringify(formData),
        });
        saveSession(data);
    }

    async function signout() {
        try {
            await apiRequest('/auth/signout', { method: 'POST' });
        } catch (err) {
            console.warn('Signout API notification skipped/failed:', err?.message);
        } finally {
            localStorage.removeItem('token');
            localStorage.removeItem('currentUser');
            setCurrentUser(null);
        }
    }

    return (
        <AuthContext.Provider value={{ currentUser, loading, signup, signin, signout, saveSession }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
