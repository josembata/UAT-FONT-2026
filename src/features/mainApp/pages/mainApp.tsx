import { useState, useEffect, useContext } from "react";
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
    const [windowWidth, setwindowWidth] = useState(window.innerWidth);
    const [currentMenu, setCurrentMenu] = useState('dashboard');
    const [subContents, setSubContents] = useState<subContentType | null>(null);
    const [subCurrentMenu, setSubCurrentMenu] = useState<string | null>('dashboard');
    
    // 👇 ADD THIS LINE
    const [miniSubCurrentMenu, setMiniSubCurrentMenu] = useState<string | null>(null);

    useEffect(()=>{

        addEventListener('resize', ()=>setwindowWidth(window.innerWidth));

        return removeEventListener('resize',()=>{});

    },[windowWidth]);

    const initialMenustate = windowWidth > 720 ? true : false;
    
    const [navMenu, setNavMenu] = useState(initialMenustate);

    console.log(windowWidth)
    
    const location = useLocation();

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

    return (
        <div className="flex h-screen overflow-hidden">
            {/* Mobile overlay */}
            {windowWidth < 720 && navMenu && (
                <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-md">
                    <button
                        onClick={() => setNavMenu(false)}
                        className="fixed right-4 top-4 cursor-pointer text-4xl text-white drop-shadow-2xl transition-all hover:scale-110 hover:text-pink-300"
                        aria-label="Close menu"
                    >
                        <AiFillCloseCircle />
                    </button>
                </div>
            )}

            {/* Sidebar */}
            <SideNavContainer navMenu={navMenu} windowWidth={windowWidth}>
                <SideNavContents
                    params={{
                        currentMenu,
                        setCurrentMenu,
                        subContents,
                        setSubContents,
                        subCurrentMenu,
                        setSubCurrentMenu,
                        miniSubCurrentMenu,
                        setMiniSubCurrentMenu
                    }}
                />
            </SideNavContainer>

            {/* Main content area */}
            <div className={`flex h-screen flex-1 flex-col ${windowWidth < 720 && navMenu ? 'overflow-hidden' : 'overflow-auto'}`}>
                <Header
                    setNavMenu={setNavMenu}
                    navMenu={navMenu}
                    currentMenu={currentMenu}
                    windowWidth={windowWidth}
                    setCurrentMenu={setCurrentMenu}
                    setSubCurrentMenu={setSubCurrentMenu}
                />

                <main className="flex-1 overflow-auto p-6 md:p-8">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}