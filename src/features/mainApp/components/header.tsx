import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { HiBars3BottomLeft, HiBars3BottomRight } from "react-icons/hi2";
import { IoSettingsOutline, IoSparklesOutline } from "react-icons/io5";
import { BsPatchQuestion } from "react-icons/bs";
import { FiChevronDown, FiLogOut, FiUser } from "react-icons/fi";
import { AuthContextProvider } from "../../../stores/authContext";
import "./header.css";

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
        <>
            <header className="main-header-shell">
                <div className="main-header-left">
                    <button className="main-header-menu-btn" type="button" onClick={() => setNavMenu(!navMenu)}>
                        {
                            navMenu ? <HiBars3BottomLeft/> : <HiBars3BottomRight/>
                        }
                    </button>

                    <button
                        type="button"
                        className="main-header-brand"
                        onClick={() => {
                            navigate('/main-app/dashboard');
                            setCurrentMenu('dashboard');
                            setSubCurrentMenu('dashboard');
                        }}
                    >
                        <span className="main-header-brand-kicker">Alpha halal Fund</span>
                        <span className="main-header-brand-title">Management System</span>
                    </button>
                </div>
                
                <div className="main-header-right">
                    <button type="button" className="main-header-icon-btn" title="Help Center" aria-label="Help Center">
                        <BsPatchQuestion />
                    </button>
                    <button type="button" className="main-header-icon-btn" title="Settings" aria-label="Settings" onClick={handleSettingsClick}>
                        <IoSettingsOutline />
                    </button>
                    <button type="button" className="main-header-icon-btn" title="Highlights" aria-label="Highlights">
                        <IoSparklesOutline />
                    </button>
                    
                    <div ref={menuRef} className="main-header-user-wrap">
                        <button type="button" className="main-header-user-trigger" onClick={() => setMenu(!menu)}>
                            <span className="main-header-avatar sbColor">{initials}</span>
                            <span className="main-header-user-meta">
                                <strong>{displayName}</strong>
                                <small>{role}</small>
                            </span>
                            <span className={`main-header-chevron ${menu ? "open" : ""}`}>
                                <FiChevronDown />
                            </span>
                        </button>
                        
                        {menu && (
                            <div className="main-header-user-dropdown">
                                <div className="main-header-user-top">
                                    <strong>{displayName}</strong>
                                    <span>{email}</span>
                                </div>
                                <button type="button" className="main-header-user-action" onClick={handleProfileClick}>
                                    <FiUser />
                                    <span>Profile</span>
                                </button>
                                <button type="button" className="main-header-user-action" onClick={handleSettingsClick}>
                                    <IoSettingsOutline />
                                    <span>Settings</span>
                                </button>
                                <button
                                    type="button"
                                    className="main-header-user-action"
                                    onClick={() => {
                                        navigate('/main-app/dashboard');
                                        setCurrentMenu('dashboard');
                                        setSubCurrentMenu('dashboard');
                                        setMenu(false);
                                    }}
                                >
                                    <IoSparklesOutline />
                                    <span>Dashboard</span>
                                </button>
                                <button type="button" className="main-header-user-action danger" onClick={() => void handleLogout()}>
                                    <FiLogOut />
                                    <span>Logout</span>
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </header>
        </>
    );
}