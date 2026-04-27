import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { HiBars3BottomLeft, HiBars3BottomRight } from "react-icons/hi2";
import { IoSettingsOutline, IoSparklesOutline } from "react-icons/io5";
import { BsPatchQuestion } from "react-icons/bs";
import { FiChevronDown, FiLogOut, FiUser } from "react-icons/fi";
import { AuthContextProvider } from "../../../stores/authContext";

interface Props {
    navMenu: boolean,
    setNavMenu: (arg: boolean) => void;
    windowWidth: string | number;
    currentMenu: string;
    setCurrentMenu: (arg: string) => void;
    setSubCurrentMenu: (arg: string) => void;
}

export default function Header({ navMenu, setNavMenu, windowWidth: _windowWidth, currentMenu: _currentMenu, setCurrentMenu, setSubCurrentMenu }: Props) {
    const [menu, setMenu] = useState(false);
    const navigate = useNavigate();
    const menuRef = useRef<HTMLDivElement>(null);
    const authContext = useContext(AuthContextProvider);

    const fallbackUser = useMemo(() => {
        try {
            const raw = localStorage.getItem("alpha_user");
            return raw ? JSON.parse(raw) : null;
        } catch {
            return null;
        }
    }, []);

    const user = authContext?.user || fallbackUser;
    const displayName = user?.fullName || user?.username || "User";
    const email = user?.email || "No email";
    const role = user?.roleName || "User";

    const initials = useMemo(() => {
        const source = (displayName || "U").trim();
        if (!source) return "U";
        const parts = source.split(/\s+/).filter(Boolean);
        if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
        return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
    }, [displayName]);

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setMenu(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleProfileClick = () => {
        setMenu(false);
        setCurrentMenu('settings');
        setSubCurrentMenu('profile');
        navigate('/main-app/profile');
    };

    const handleSettingsClick = () => {
        setMenu(false);
        setCurrentMenu('settings');
        setSubCurrentMenu('settings');
        navigate('/main-app/settings');
    };

    const handleLogout = async () => {
        try {
            await authContext?.signOut?.();
        } catch {
            // Ignore logout API errors and continue with client-side sign out.
        } finally {
            authContext?.setUser(null);
            setMenu(false);
            navigate("/auth/sign-in");
        }
    };

    return (
        <header className="sticky top-0 z-50 w-full border-b border-white/20 bg-white/80 backdrop-blur-xl shadow-lg shadow-purple-500/10">
            <div className="flex h-16 items-center justify-between px-4 md:px-6">
                {/* Left Section */}
                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={() => setNavMenu(!navMenu)}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 text-white shadow-lg shadow-purple-500/50 transition-all hover:shadow-xl hover:shadow-purple-500/60 hover:scale-105 active:scale-95"
                    >
                        {navMenu ? <HiBars3BottomLeft className="h-5 w-5" /> : <HiBars3BottomRight className="h-5 w-5" />}
                    </button>

                    <button
                        type="button"
                        onClick={() => {
                            navigate('/main-app/dashboard');
                            setCurrentMenu('dashboard');
                            setSubCurrentMenu('dashboard');
                        }}
                        className="hidden flex-col items-start text-left sm:flex"
                    >
                        <span className="text-xs font-semibold uppercase tracking-wider text-purple-600">Alpha Halal Fund</span>
                        <span className="gradient-text text-lg font-extrabold leading-tight">Management System</span>
                    </button>
                </div>

                {/* Right Section */}
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        title="Help Center"
                        className="hidden h-10 w-10 items-center justify-center rounded-xl bg-white/50 text-purple-600 backdrop-blur-sm transition-all hover:bg-white hover:shadow-lg hover:scale-105 md:inline-flex"
                    >
                        <BsPatchQuestion className="h-5 w-5" />
                    </button>
                    <button
                        type="button"
                        title="Settings"
                        onClick={handleSettingsClick}
                        className="hidden h-10 w-10 items-center justify-center rounded-xl bg-white/50 text-purple-600 backdrop-blur-sm transition-all hover:bg-white hover:shadow-lg hover:scale-105 md:inline-flex"
                    >
                        <IoSettingsOutline className="h-5 w-5" />
                    </button>
                    <button
                        type="button"
                        title="Highlights"
                        className="hidden h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-yellow-400 to-orange-500 text-white shadow-lg shadow-orange-500/50 transition-all hover:shadow-xl hover:scale-105 md:inline-flex"
                    >
                        <IoSparklesOutline className="h-5 w-5" />
                    </button>

                    {/* User Menu */}
                    <div ref={menuRef} className="relative">
                        <button
                            type="button"
                            onClick={() => setMenu(!menu)}
                            className="flex items-center gap-2 rounded-full bg-white/90 py-1 pl-1 pr-3 shadow-lg shadow-purple-500/20 backdrop-blur-sm ring-1 ring-white/50 transition-all hover:shadow-xl hover:shadow-purple-500/30"
                        >
                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-purple-500 via-pink-500 to-orange-500 text-xs font-bold text-white shadow-lg">
                                {initials}
                            </div>
                            <div className="hidden flex-col items-start text-left sm:flex">
                                <span className="text-sm font-bold text-slate-900">{displayName}</span>
                                <span className="text-xs font-medium text-purple-600">{role}</span>
                            </div>
                            <FiChevronDown className={`h-4 w-4 text-purple-600 transition-transform ${menu ? 'rotate-180' : ''}`} />
                        </button>

                        {menu && (
                            <div className="absolute right-0 top-12 w-64 animate-in fade-in slide-in-from-top-2 rounded-2xl border border-white/50 bg-white/95 p-2 shadow-2xl shadow-purple-500/20 backdrop-blur-xl">
                                <div className="border-b border-purple-100 px-3 py-3">
                                    <p className="text-sm font-bold text-slate-900">{displayName}</p>
                                    <p className="text-xs font-medium text-purple-600">{email}</p>
                                </div>
                                <div className="py-1">
                                    <button
                                        type="button"
                                        onClick={handleProfileClick}
                                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition-all hover:bg-gradient-to-r hover:from-purple-50 hover:to-pink-50 hover:text-purple-700 hover:shadow-sm"
                                    >
                                        <FiUser className="h-4 w-4" />
                                        <span>Profile</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleSettingsClick}
                                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition-all hover:bg-gradient-to-r hover:from-purple-50 hover:to-pink-50 hover:text-purple-700 hover:shadow-sm"
                                    >
                                        <IoSettingsOutline className="h-4 w-4" />
                                        <span>Settings</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            navigate('/main-app/dashboard');
                                            setCurrentMenu('dashboard');
                                            setSubCurrentMenu('dashboard');
                                            setMenu(false);
                                        }}
                                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition-all hover:bg-gradient-to-r hover:from-yellow-50 hover:to-orange-50 hover:text-orange-700 hover:shadow-sm"
                                    >
                                        <IoSparklesOutline className="h-4 w-4" />
                                        <span>Dashboard</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => void handleLogout()}
                                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-red-600 transition-all hover:bg-gradient-to-r hover:from-red-50 hover:to-pink-50 hover:shadow-sm"
                                    >
                                        <FiLogOut className="h-4 w-4" />
                                        <span>Logout</span>
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </header>
    );
}