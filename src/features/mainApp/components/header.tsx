import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { HiBars3BottomLeft, HiBars3BottomRight } from "react-icons/hi2";
import { IoSettingsOutline, IoSparklesOutline } from "react-icons/io5";
import { BsPatchQuestion } from "react-icons/bs";
import { FiChevronDown, FiLogOut, FiMonitor, FiSidebar, FiSun, FiUser } from "react-icons/fi";
import { RiShieldFlashLine } from "react-icons/ri";
import { AuthContextProvider } from "../../../stores/authContext";

interface Props {
    navMenu: boolean,
    setNavMenu: (arg: boolean) => void;
    appTheme: "public" | "executive";
    setAppTheme: (arg: "executive" | "public") => void;
    windowWidth: string | number;
    currentMenu: string;
    setCurrentMenu: (arg: string) => void;
    setSubCurrentMenu: (arg: string) => void;
}

export default function Header({ navMenu, setNavMenu, appTheme, setAppTheme, currentMenu: _currentMenu, setCurrentMenu, setSubCurrentMenu }: Props) {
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
    const currentSectionLabel = useMemo(() => {
        if (!_currentMenu || _currentMenu === "dashboard") {
            return "Executive overview";
        }

        return _currentMenu
            .split("_")
            .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
            .join(" ");
    }, [_currentMenu]);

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

    const isPublicTheme = appTheme === "public";

    return (
        <header className="app-header sticky top-0 z-50 w-full">
            <div className="flex min-h-[76px] items-center justify-between gap-4 px-4 py-3 md:px-6">
                {/* Left Section */}
                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={() => setNavMenu(!navMenu)}
                        className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl border transition-all active:translate-y-0 ${
                            isPublicTheme
                                ? "border-[rgba(23,32,51,0.1)] bg-[rgba(255,255,255,0.88)] text-[var(--color-ink-900)] shadow-[0_12px_24px_rgba(16,25,42,0.08)] hover:-translate-y-0.5 hover:shadow-[0_16px_30px_rgba(16,25,42,0.12)]"
                                : "border-[rgba(201,169,97,0.22)] bg-[linear-gradient(135deg,rgba(9,26,48,0.96),rgba(16,57,87,0.96))] text-[var(--color-cream-0)] shadow-[0_20px_40px_rgba(6,17,32,0.28)] hover:-translate-y-0.5 hover:shadow-[0_24px_45px_rgba(6,17,32,0.35)]"
                        }`}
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
                        className="hidden min-w-0 flex-col items-start text-left sm:flex"
                    >
                        <span className="text-[10px] font-semibold uppercase tracking-[0.34em] text-[var(--color-gold-400)]">Alpha Halal Fund</span>
                        <span className="text-lg font-black leading-tight text-[var(--color-ink-950)]">Management System</span>
                        <span className="mt-1 text-xs font-medium text-[var(--color-slate-500)]">{currentSectionLabel}</span>
                    </button>
                </div>

                {/* Right Section */}
                <div className="flex items-center gap-2 md:gap-3">
                    <div className="hidden items-center gap-3 rounded-[20px] border border-[rgba(10,50,79,0.08)] bg-[rgba(255,255,255,0.68)] px-4 py-2 shadow-[0_16px_40px_rgba(12,26,46,0.08)] backdrop-blur-xl xl:flex">
                        <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,rgba(203,168,93,0.18),rgba(10,120,138,0.18))] text-[var(--color-ink-950)]">
                            <RiShieldFlashLine className="h-5 w-5" />
                        </div>
                        <div className="text-left">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--color-slate-500)]">Fund cockpit</p>
                            <p className="text-sm font-semibold text-[var(--color-ink-950)]">Confident operations with premium control surfaces</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        title={isPublicTheme ? "Switch to Executive theme" : "Switch to Public theme"}
                        onClick={() => setAppTheme(isPublicTheme ? "executive" : "public")}
                        className="hidden h-11 items-center justify-center gap-2 rounded-2xl border border-[rgba(10,50,79,0.08)] bg-[rgba(255,255,255,0.68)] px-4 text-[var(--color-ink-700)] backdrop-blur-xl transition-all hover:-translate-y-0.5 hover:bg-white hover:text-[var(--color-ink-950)] hover:shadow-[0_18px_40px_rgba(12,26,46,0.16)] lg:inline-flex"
                    >
                        {isPublicTheme ? <FiMonitor className="h-4 w-4" /> : <FiSun className="h-4 w-4" />}
                        <span className="text-sm font-semibold">{isPublicTheme ? "Executive" : "Public"}</span>
                    </button>
                    <button
                        type="button"
                        title="Help Center"
                        className="hidden h-11 w-11 items-center justify-center rounded-2xl border border-[rgba(10,50,79,0.08)] bg-[rgba(255,255,255,0.68)] text-[var(--color-ink-700)] backdrop-blur-xl transition-all hover:-translate-y-0.5 hover:bg-white hover:text-[var(--color-ink-950)] hover:shadow-[0_18px_40px_rgba(12,26,46,0.16)] md:inline-flex"
                    >
                        <BsPatchQuestion className="h-5 w-5" />
                    </button>
                    <button
                        type="button"
                        title="Settings"
                        onClick={handleSettingsClick}
                        className="hidden h-11 w-11 items-center justify-center rounded-2xl border border-[rgba(10,50,79,0.08)] bg-[rgba(255,255,255,0.68)] text-[var(--color-ink-700)] backdrop-blur-xl transition-all hover:-translate-y-0.5 hover:bg-white hover:text-[var(--color-ink-950)] hover:shadow-[0_18px_40px_rgba(12,26,46,0.16)] md:inline-flex"
                    >
                        <IoSettingsOutline className="h-5 w-5" />
                    </button>
                    <button
                        type="button"
                        title="Highlights"
                        className="hidden h-11 w-11 items-center justify-center rounded-2xl border border-[rgba(201,169,97,0.18)] bg-[linear-gradient(135deg,var(--color-gold-400),#f4b942)] text-[var(--color-ink-950)] shadow-[0_18px_40px_rgba(201,169,97,0.32)] transition-all hover:-translate-y-0.5 hover:shadow-[0_22px_44px_rgba(201,169,97,0.42)] md:inline-flex"
                    >
                        <IoSparklesOutline className="h-5 w-5" />
                    </button>

                    {/* User Menu */}
                    <div ref={menuRef} className="relative">
                        <button
                            type="button"
                            onClick={() => setMenu(!menu)}
                            className="flex items-center gap-3 rounded-full border border-[rgba(10,50,79,0.08)] bg-[rgba(255,255,255,0.78)] py-1.5 pl-1.5 pr-4 shadow-[0_18px_40px_rgba(12,26,46,0.14)] backdrop-blur-xl transition-all hover:-translate-y-0.5 hover:shadow-[0_22px_44px_rgba(12,26,46,0.2)]"
                        >
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[linear-gradient(135deg,var(--color-ink-950),var(--color-teal-500))] text-xs font-bold text-white shadow-[0_12px_24px_rgba(7,23,43,0.28)]">
                                {initials}
                            </div>
                            <div className="hidden flex-col items-start text-left sm:flex">
                                <span className="text-sm font-bold text-[var(--color-ink-950)]">{displayName}</span>
                                <span className="text-xs font-medium text-[var(--color-slate-500)]">{role}</span>
                            </div>
                            <FiChevronDown className={`h-4 w-4 text-[var(--color-ink-700)] transition-transform ${menu ? 'rotate-180' : ''}`} />
                        </button>

                        {menu && (
                            <div className="absolute right-0 top-14 w-72 rounded-[28px] border border-[rgba(10,50,79,0.08)] bg-[rgba(255,255,255,0.82)] p-2.5 shadow-[0_32px_80px_rgba(8,20,37,0.24)] backdrop-blur-2xl animate-[modalFloatIn_220ms_cubic-bezier(0.16,1,0.3,1)]">
                                <div className="rounded-[22px] bg-[linear-gradient(135deg,rgba(7,23,43,0.96),rgba(16,57,87,0.96))] px-4 py-4 text-white">
                                    <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[rgba(255,255,255,0.62)]">Workspace identity</p>
                                    <p className="mt-2 text-base font-bold">{displayName}</p>
                                    <p className="mt-1 text-xs font-medium text-[rgba(255,255,255,0.72)]">{email}</p>
                                    <div className="mt-3 inline-flex rounded-full border border-white/10 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--color-gold-300)]">
                                        {role}
                                    </div>
                                </div>
                                <div className="py-2">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setNavMenu(!navMenu);
                                            setMenu(false);
                                        }}
                                        className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-sm font-medium text-[var(--color-ink-800)] transition-all hover:bg-[rgba(8,42,66,0.06)] hover:text-[var(--color-ink-950)]"
                                    >
                                        <FiSidebar className="h-4 w-4" />
                                        <span>{navMenu ? "Collapse Sidebar" : "Expand Sidebar"}</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setAppTheme(isPublicTheme ? "executive" : "public");
                                            setMenu(false);
                                        }}
                                        className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-sm font-medium text-[var(--color-ink-800)] transition-all hover:bg-[rgba(8,42,66,0.06)] hover:text-[var(--color-ink-950)]"
                                    >
                                        {isPublicTheme ? <FiMonitor className="h-4 w-4" /> : <FiSun className="h-4 w-4" />}
                                        <span>{isPublicTheme ? "Use Executive Theme" : "Use Public Theme"}</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleProfileClick}
                                        className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-sm font-medium text-[var(--color-ink-800)] transition-all hover:bg-[rgba(8,42,66,0.06)] hover:text-[var(--color-ink-950)]"
                                    >
                                        <FiUser className="h-4 w-4" />
                                        <span>Profile</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleSettingsClick}
                                        className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-sm font-medium text-[var(--color-ink-800)] transition-all hover:bg-[rgba(8,42,66,0.06)] hover:text-[var(--color-ink-950)]"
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
                                        className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-sm font-medium text-[var(--color-ink-800)] transition-all hover:bg-[rgba(201,169,97,0.14)] hover:text-[var(--color-ink-950)]"
                                    >
                                        <IoSparklesOutline className="h-4 w-4" />
                                        <span>Dashboard</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => void handleLogout()}
                                        className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-sm font-semibold text-[#b42318] transition-all hover:bg-[rgba(180,35,24,0.08)]"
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
