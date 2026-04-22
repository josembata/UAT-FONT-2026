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
        <div style={{ display: 'flex' }}>
            {
                (windowWidth < 720 && navMenu) && <div style={{
                    width:'100vw',
                    height:'100vh',
                    zIndex:1,
                    position:'fixed',
                    top:'0',
                    left:0,
                    backdropFilter:'blur(5px)',
                }}>
                    <span onClick={()=>setNavMenu(false)} 
                      className="rAccentColor"
                      style={{
                        fontSize:'40px', 
                        position:'fixed',
                        right:'10px',
                        top:'10px',
                        cursor:'pointer'
                        }}>
                        <AiFillCloseCircle/>                        
                    </span>
                </div>
            }
            <SideNavContainer navMenu = {navMenu} windowWidth={windowWidth}>
                <SideNavContents
                    params={{
                        currentMenu,
                        setCurrentMenu,
                        subContents,
                        setSubContents,
                        subCurrentMenu,
                        setSubCurrentMenu,
                        miniSubCurrentMenu,        // 👈 ADD THIS
                        setMiniSubCurrentMenu      // 👈 ADD THIS
                    }}
                />
            </SideNavContainer>
            
            <div style={{ 
                padding: '0px', 
                width: navMenu ? 'calc(100vw - 230px)' : '100%', 
                display: 'flex', 
                flexDirection: 'column', 
                gap: '20px', 
                paddingBottom: '30px',
                height:'100vh',
                overflow:
                windowWidth > 720
                    ? 'scroll'
                    : navMenu && windowWidth < 720
                    ? 'hidden'
                    : 'scroll',
            }}>
                <Header 
                    setNavMenu={setNavMenu}
                    navMenu={navMenu}
                    currentMenu={currentMenu}
                    windowWidth={windowWidth}
                    setCurrentMenu={setCurrentMenu}
                    setSubCurrentMenu={setSubCurrentMenu}
                />

                <Outlet />
            </div>
        </div>
    );
}