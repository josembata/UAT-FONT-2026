import { useState, useEffect, useContext, useRef } from "react";
import { useLocation, Outlet, useNavigate } from "react-router-dom";
import SideNavContainer from "../components/sideNavContainer";
import SideNavContents from "../components/sideNavContents";
import Header from "../components/header";
import { AiFillCloseCircle } from "react-icons/ai";
import { api, markApiErrorHandled } from "../../../config/api";
import { AuthContextProvider } from "../../../stores/authContext";

interface subContentType {
    menu: string;
    items: any[];
}

interface OnboardingStatus {
    requiresOnboarding: boolean;
    pendingApproval: boolean;
}

type AppThemeMode = "executive" | "public";

function normalizeRoleToken(value: string | null | undefined): string {
    if (!value) {
        return "";
    }
    return value.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function isInvestorRole(roleCode: string | null | undefined, roleName: string | null | undefined): boolean {
    const code = normalizeRoleToken(roleCode);
    const name = normalizeRoleToken(roleName);
    return code === "INVESTOR" || name === "INVESTOR" || code === "ROLEINVESTOR" || name === "ROLEINVESTOR";
}

function isTransactionRestrictedPath(pathname: string): boolean {
    return pathname.startsWith("/main-app/transactions_management")
        || pathname.startsWith("/main-app/investment_allocation")
        || pathname.startsWith("/main-app/account_journal")
        || pathname.startsWith("/main-app/nav_management")
        || pathname.startsWith("/main-app/reports");
}

export default function MainApp() {
    const authCtx = useContext(AuthContextProvider);
    const navigate = useNavigate();
    const previousPathRef = useRef<string | null>(null);
    const [windowWidth, setwindowWidth] = useState(window.innerWidth);
    const [currentMenu, setCurrentMenu] = useState('dashboard');
    const [subContents, setSubContents] = useState<subContentType | null>(null);
    const [subCurrentMenu, setSubCurrentMenu] = useState<string | null>('dashboard');
    
    // 👇 ADD THIS LINE
    const [miniSubCurrentMenu, setMiniSubCurrentMenu] = useState<string | null>(null);

    useEffect(() => {
        const handleResize = () => setwindowWidth(window.innerWidth);
        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
    }, []);

    const [appTheme, setAppTheme] = useState<AppThemeMode>(() => {
        const stored = localStorage.getItem("alpha-main-theme");
        return stored === "public" ? "public" : "executive";
    });
    const [navMenu, setNavMenu] = useState<boolean>(() => {
        const stored = localStorage.getItem("alpha-main-sidebar-open");
        if (stored === "true") return true;
        if (stored === "false") return false;
        return window.innerWidth > 720;
    });

    const location = useLocation();

    useEffect(() => {
        localStorage.setItem("alpha-main-theme", appTheme);
    }, [appTheme]);

    useEffect(() => {
        localStorage.setItem("alpha-main-sidebar-open", String(navMenu));
    }, [navMenu]);

    useEffect(() => {
        const checkOnboardingGate = async () => {
            const user = authCtx?.user;
            const investorUser = isInvestorRole(user?.roleCode, user?.roleName);

            if (!investorUser) {
                return;
            }

            if (!isTransactionRestrictedPath(location.pathname)) {
                return;
            }

            try {
                const res = await api.get<OnboardingStatus>("/investor/onboarding");
                const blocked = res.data?.requiresOnboarding || res.data?.pendingApproval;
                if (blocked) {
                    navigate("/main-app/dashboard", { replace: true });
                }
            } catch (error) {
                markApiErrorHandled(error);
            }
        };

        void checkOnboardingGate();
    }, [authCtx?.user?.roleCode, authCtx?.user?.roleName, location.pathname, navigate]);

    // Sync URL to state for menu highlighting
    useEffect(() => {
        const pathParts = location.pathname.split('/').filter(part => part);
        
        if (pathParts.length >= 2) {
            const mainMenu = pathParts[1];
            setCurrentMenu(mainMenu);
            
            if (pathParts.length >= 3) {
                const subMenu = pathParts[2];
                setSubCurrentMenu(subMenu);
            }
            
            // 👇 ADD THIS - For 3-level menu
            if (pathParts.length >= 4) {
                const miniSubMenu = pathParts[3];
                setMiniSubCurrentMenu(miniSubMenu);
            }
        }
    }, [location.pathname]);

    useEffect(() => {
        if (previousPathRef.current !== null && previousPathRef.current !== location.pathname && windowWidth < 720 && navMenu) {
            setNavMenu(false);
        }

        previousPathRef.current = location.pathname;
    }, [location.pathname, navMenu, setNavMenu, windowWidth]);

    return (
        <div className={`app-shell app-shell--${appTheme} flex h-screen overflow-hidden`}>
            {/* Mobile overlay */}
            {windowWidth < 720 && navMenu && (
                <div className="fixed inset-0 z-40 bg-[rgba(5,16,33,0.58)] backdrop-blur-xl">
                    <button
                        onClick={() => setNavMenu(false)}
                        className="fixed right-4 top-4 inline-flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/10 text-4xl text-white shadow-2xl shadow-black/30 transition-all hover:scale-105 hover:bg-white/20"
                        aria-label="Close menu"
                    >
                        <AiFillCloseCircle />
                    </button>
                </div>
            )}

            {/* Sidebar */}
            <SideNavContainer navMenu={navMenu} windowWidth={windowWidth} appTheme={appTheme}>
                <SideNavContents
                    params={{
                        currentMenu,
                        setCurrentMenu,
                        subContents,
                        setSubContents,
                        subCurrentMenu,
                        setSubCurrentMenu,
                        miniSubCurrentMenu,
                        setMiniSubCurrentMenu,
                        appTheme,
                    }}
                />
            </SideNavContainer>

            {/* Main content area */}
            <div className={`app-shell__main flex h-screen flex-1 flex-col ${windowWidth < 720 && navMenu ? 'overflow-hidden' : 'overflow-auto'}`}>
                <Header
                    setNavMenu={setNavMenu}
                    navMenu={navMenu}
                    appTheme={appTheme}
                    setAppTheme={setAppTheme}
                    currentMenu={currentMenu}
                    windowWidth={windowWidth}
                    setCurrentMenu={setCurrentMenu}
                    setSubCurrentMenu={setSubCurrentMenu}
                />

                <main className="app-shell__content flex-1 overflow-auto px-4 pb-6 pt-4 md:px-6 md:pb-8 md:pt-5 xl:px-8">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
