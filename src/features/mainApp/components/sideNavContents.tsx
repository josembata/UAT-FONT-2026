import { useEffect, useMemo, useState, type ReactNode } from "react";
import { HiHome, HiUser } from "react-icons/hi2";
import { MdKeyboardArrowRight, MdOutlineSettings } from "react-icons/md";
import { CiSquarePlus } from "react-icons/ci";
import { FaMoneyBills } from "react-icons/fa6";
import { RiFundsLine, RiRefund2Fill } from "react-icons/ri";
import { useLocation, useNavigate } from "react-router-dom";
import companyLogo from "/alphalogo.png";
import { api } from "../../../config/api";

interface Props {
    params: {
        currentMenu: string,
        setCurrentMenu: (arg: string) => void,
        subCurrentMenu: string | null,
        setSubCurrentMenu: (arg: string) => void,
        subContents: SubContentType | null,
        setSubContents: (arg: SubContentType | null) => void,
        miniSubCurrentMenu: string | null,
        setMiniSubCurrentMenu: (arg: string) => void,
        appTheme: "executive" | "public",
    }
}

interface SubContentType {
    menu: string;
    items: string[];
}

interface MenuLeaf {
    label: string;
    routeSegment: string;
    resourceKey?: string;
}

interface MenuGroup {
    label: string;
    items: MenuLeaf[];
}

interface MenuSection {
    key: string;
    label: string;
    icon: ReactNode;
    groups?: MenuGroup[];
    items?: MenuLeaf[];
}

const MENU_SECTIONS: MenuSection[] = [
    {
        key: "investor_management",
        label: "Investor Management",
        icon: <HiUser style={{ fontSize: 16, position: "relative", top: 2 }} />,
        items: [
            { label: "investors", routeSegment: "investors", resourceKey: "investors" },
            { label: "investor identifications", routeSegment: "investor-identifications", resourceKey: "investor-identifications" },
            { label: "investor bank accounts", routeSegment: "investor-bank-accounts", resourceKey: "investor-bank-accounts" },
            { label: "investor contacts", routeSegment: "investor-contacts", resourceKey: "investor-contacts" },
            { label: "investor nominees", routeSegment: "investor-nominees", resourceKey: "investor-nominees" },
            { label: "investor documents", routeSegment: "investor-documents", resourceKey: "investor-documents" },
            { label: "investor accounts", routeSegment: "investor-accounts", resourceKey: "investor-accounts" },
        ],
    },
    {
        key: "funds",
        label: "Fund Management",
        icon: <RiFundsLine style={{ fontSize: 17, position: "relative", top: 2 }} />,
        items: [
            { label: "funds", routeSegment: "funds", resourceKey: "funds" },
            { label: "share classes", routeSegment: "fund-share-classes", resourceKey: "fund-share-classes" },
            { label: "fund parameters", routeSegment: "fund-parameters", resourceKey: "fund-parameters" },
            { label: "fund bank accounts", routeSegment: "fund-bank-accounts", resourceKey: "fund-bank-accounts" },
            { label: "investment asset classes", routeSegment: "investment-asset-classes", resourceKey: "funds" },
            { label: "investment instruments", routeSegment: "investment-instruments", resourceKey: "funds" },
            { label: "fund compliance", routeSegment: "fund-compliance", resourceKey: "fund-compliance" },
        ],
    },
    {
        key: "transactions_management",
        label: "Transactions Management",
        icon: <FaMoneyBills style={{ fontSize: 15, position: "relative", top: 2 }} />,
        items: [
            { label: "subscriptions", routeSegment: "subscriptions", resourceKey: "subscriptions" },
            { label: "trade orders", routeSegment: "trade-orders", resourceKey: "trade-orders" },
            { label: "treasury & liquidity", routeSegment: "treasury-liquidity", resourceKey: "treasury-liquidity" },
            { label: "fee engine", routeSegment: "fee-engine", resourceKey: "fee-engine" },
            { label: "income distributions", routeSegment: "income-distributions", resourceKey: "income-distributions" },
            { label: "corporate actions", routeSegment: "corporate-actions", resourceKey: "corporate-actions" },
            { label: "bank transactions management", routeSegment: "bank-transactions-management", resourceKey: "bank-transactions" },
            { label: "subscription receipts", routeSegment: "subscription-receipts", resourceKey: "subscriptions" },
            { label: "redemptions", routeSegment: "redemptions", resourceKey: "redemptions" },
            { label: "redemption payments", routeSegment: "redemption-payments", resourceKey: "redemption-payments" },
            { label: "operations work queue", routeSegment: "operations-work-queue", resourceKey: "operations-work-queue" },
            { label: "transaction approvals", routeSegment: "transaction-approvals", resourceKey: "transaction-approvals" },
            { label: "unit ledger", routeSegment: "unit-ledger", resourceKey: "unit-ledger" },
            { label: "investor holdings", routeSegment: "investor-holdings", resourceKey: "holdings" },
            { label: "audit trail", routeSegment: "audit-trail", resourceKey: "audit-trail" },
        ],
    },
    {
        key: "account_journal",
        label: "Account Journal",
        icon: <RiRefund2Fill style={{ fontSize: 17, position: "relative", top: 2 }} />,
        items: [
            { label: "chart of account", routeSegment: "chart-of-account", resourceKey: "accounting-journals" },
            { label: "manual journal entry", routeSegment: "manual-journal-entry", resourceKey: "accounting-journals" },
            { label: "trial balance", routeSegment: "trial-balance", resourceKey: "accounting-reports" },
        ],
    },
    {
        key: "investment_allocation",
        label: "Investment Allocation",
        icon: <RiRefund2Fill style={{ fontSize: 17, position: "relative", top: 2 }} />,
        items: [
            { label: "allocation batches", routeSegment: "allocation-batches", resourceKey: "investment-allocations" },
        ],
    },
    {
        key: "nav_management",
        label: "NAV Management",
        icon: <RiRefund2Fill style={{ fontSize: 17, position: "relative", top: 2 }} />,
        items: [
            { label: "nav calculation", routeSegment: "nav-calculation", resourceKey: "nav-prices" },
            { label: "fund portfolio", routeSegment: "fund-portfolio", resourceKey: "funds" },
        ],
    },
    {
        key: "reports",
        label: "Reports",
        icon: <RiRefund2Fill style={{ fontSize: 17, position: "relative", top: 2 }} />,
        items: [
            { label: "management & regulatory reporting", routeSegment: "management-regulatory-reporting", resourceKey: "accounting-reports" },
            { label: "investor statement", routeSegment: "investor-statement", resourceKey: "accounting-reports" },
            { label: "transaction history", routeSegment: "transaction-history", resourceKey: "accounting-reports" },
            { label: "unit balance report", routeSegment: "unit-balance-report", resourceKey: "accounting-reports" },
            { label: "subscription report", routeSegment: "subscription-report", resourceKey: "accounting-reports" },
            { label: "redemption report", routeSegment: "redemption-report", resourceKey: "accounting-reports" },
            { label: "nav report", routeSegment: "nav-report", resourceKey: "accounting-reports" },
            { label: "portfolio summary", routeSegment: "portfolio-summary", resourceKey: "accounting-reports" },
            { label: "cash-bank report", routeSegment: "cash-bank-report", resourceKey: "accounting-reports" },
            { label: "general-ledger report", routeSegment: "general-ledger-report", resourceKey: "accounting-reports" },
            { label: "journal-entries report", routeSegment: "journal-entries-report", resourceKey: "accounting-reports" },
            { label: "holdings-as-of report", routeSegment: "holdings-as-of-report", resourceKey: "accounting-reports" },
            { label: "maturity-schedule report", routeSegment: "maturity-schedule-report", resourceKey: "accounting-reports" },
        ],
    },
    {
        key: "setups",
        label: "Setups",
        icon: <MdOutlineSettings style={{ fontSize: 16, position: "relative", top: 2 }} />,
        groups: [
            {
                label: "user control setup",
                items: [
                    { label: "roles", routeSegment: "roles", resourceKey: "roles" },
                    { label: "permissions", routeSegment: "permissions", resourceKey: "permissions" },
                    { label: "role permissions", routeSegment: "role-permissions", resourceKey: "role-permissions" },
                    { label: "users", routeSegment: "users", resourceKey: "users" },
                    { label: "user sessions", routeSegment: "user-sessions", resourceKey: "user-sessions" },
                ],
            },
            {
                label: "master setup",
                items: [
                    { label: "countries", routeSegment: "countries", resourceKey: "countries" },
                    { label: "currencies", routeSegment: "currencies", resourceKey: "currencies" },
                    { label: "business calendar", routeSegment: "business-calendar", resourceKey: "business-calendar" },
                    { label: "system modules", routeSegment: "system-modules", resourceKey: "system-modules" },
                    { label: "number sequences", routeSegment: "number-sequences", resourceKey: "number-sequences" },
                    { label: "system parameters", routeSegment: "system-parameters", resourceKey: "system-parameters" },
                ],
            },
            {
                label: "investor setup",
                items: [
                    { label: "document types", routeSegment: "document-types", resourceKey: "document-types" },
                    { label: "identification types", routeSegment: "identification-types", resourceKey: "identification-types" },
                    { label: "investor types", routeSegment: "investor-types", resourceKey: "investor-types" },
                    { label: "risk categories", routeSegment: "risk-categories", resourceKey: "risk-categories" },
                    { label: "kyc statuses", routeSegment: "kyc-statuses", resourceKey: "kyc-statuses" },
                    { label: "investor statuses", routeSegment: "investor-statuses", resourceKey: "investor-statuses" },
                    { label: "account statuses", routeSegment: "account-statuses", resourceKey: "account-statuses" },
                ],
            },
            {
                label: "transactions setup",
                items: [
                    { label: "transaction types", routeSegment: "transaction-types", resourceKey: "transaction-types" },
                    { label: "transaction statuses", routeSegment: "transaction-statuses", resourceKey: "transaction-statuses" },
                    { label: "payment methods", routeSegment: "payment-methods", resourceKey: "payment-methods" },
                ],
            },
        ],
    },
];

export default function SideNavContents({ params }: Props) {
    const navigate = useNavigate();
    const location = useLocation();
    const [showSubMenu, setShowSubMenu] = useState(false);
    const [activeMenu, setActiveMenu] = useState<string | null>(null);
    const [expandedSubMenu, setExpandedSubMenu] = useState<string | null>(null);
    const [miniSubItems, setMiniSubItems] = useState<MenuLeaf[]>([]);
    const [resourceAccess, setResourceAccess] = useState<Record<string, boolean>>({});

    useEffect(() => {
        let isMounted = true;

        async function loadNavigationAccess() {
            try {
                const response = await api.get("/foundation/access/navigation");
                const resources = normalizeResourceAccess(response.data);
                if (isMounted) {
                    setResourceAccess(resources);
                }
            } catch {
                if (isMounted) {
                    setResourceAccess({});
                }
            }
        }

        void loadNavigationAccess();
        return () => {
            isMounted = false;
        };
    }, []);

    const visibleSections = useMemo(() => {
        return MENU_SECTIONS
            .map((section) => {
                if (section.groups) {
                    const groups = section.groups
                        .map((group) => ({
                            ...group,
                            items: group.items.filter((item) => canViewItem(item, resourceAccess)),
                        }))
                        .filter((group) => group.items.length > 0);

                    return groups.length > 0 ? { ...section, groups } : null;
                }

                const items = (section.items ?? []).filter((item) => canViewItem(item, resourceAccess));
                return items.length > 0 ? { ...section, items } : null;
            })
            .filter(Boolean) as MenuSection[];
    }, [resourceAccess]);

    const visibleSectionMap = useMemo(() => {
        return Object.fromEntries(visibleSections.map((section) => [section.key, section]));
    }, [visibleSections]);
    const isPublicTheme = params.appTheme === "public";

    const pathParts = useMemo(() => location.pathname.split("/").filter(Boolean), [location.pathname]);
    const currentSectionKey = pathParts[1] ?? null;
    const currentSubRoute = pathParts[2] ?? null;
    const currentMiniRoute = pathParts[3] ?? null;

    useEffect(() => {
        if (params.subContents && visibleSectionMap[params.subContents.menu]) {
            setActiveMenu(params.subContents.menu);
            setShowSubMenu(true);
        } else if (activeMenu) {
            setShowSubMenu(false);
            const timer = setTimeout(() => {
                setActiveMenu(null);
                setExpandedSubMenu(null);
            }, 300);
            return () => clearTimeout(timer);
        }
    }, [activeMenu, params.subContents, visibleSectionMap]);

    useEffect(() => {
        if (!currentSectionKey) {
            return;
        }

        const activeSection = visibleSectionMap[currentSectionKey];
        if (!activeSection) {
            return;
        }

        setActiveMenu(activeSection.key);
        setShowSubMenu(true);

        if (activeSection.groups && currentSubRoute) {
            const matchingGroup = activeSection.groups.find((group) => normalizePathToken(group.label) === currentSubRoute);
            if (matchingGroup) {
                setExpandedSubMenu(matchingGroup.label);
                setMiniSubItems(matchingGroup.items);
            }
        }
    }, [currentSectionKey, currentSubRoute, visibleSectionMap]);

    const handleSubMenuClick = (subMenuItem: string, mainMenu: string) => {
        const section = visibleSectionMap[mainMenu];
        if (!section) {
            return;
        }

        // Always set active state for clicked submenu
        params.setSubCurrentMenu(subMenuItem);

        if (section.groups) {
            const group = section.groups.find((entry) => entry.label === subMenuItem);
            const childItems = group?.items ?? [];
            const hasChildren = childItems.length > 0;

            if (hasChildren) {
                if (expandedSubMenu === subMenuItem) {
                    setExpandedSubMenu(null);
                    setMiniSubItems([]);
                } else {
                    setExpandedSubMenu(subMenuItem);
                    setMiniSubItems(childItems);
                }
            }
            return;
        }

        const directItem = section.items?.find((item) => item.label === subMenuItem);
        if (!directItem) {
            return;
        }

        navigate(`/main-app/${mainMenu}/${directItem.routeSegment}`);
        params.setMiniSubCurrentMenu(directItem.label);
    };

    const handleMiniSubClick = (item: MenuLeaf, mainMenu: string, subMenu: string) => {
        const subMenuPath = subMenu.replace(/\s+/g, "-").toLowerCase();
        navigate(`/main-app/${mainMenu}/${subMenuPath}/${item.routeSegment}`);
        params.setMiniSubCurrentMenu(item.label);
        params.setSubCurrentMenu(subMenu);
    };

    const renderSubMenu = (section: MenuSection) => (
        <div
            className={`
                flex w-full flex-col gap-0.5 overflow-hidden pl-3 sm:pl-4 capitalize transition-all duration-300 ease-in-out
                ${activeMenu === section.key && showSubMenu ? 'max-h-[1200px] opacity-100 translate-x-0' : 'max-h-0 opacity-0 -translate-x-2'}
            `}
        >
            {section.groups?.map((group) => {
                const isExpanded = expandedSubMenu === group.label;
                const isActiveGroup = (section.key === currentSectionKey && normalizePathToken(group.label) === currentSubRoute) || params.subCurrentMenu === group.label;

                return (
                    <div key={group.label} className="flex flex-col">
                        <button
                            onClick={() => handleSubMenuClick(group.label, section.key)}
                            className={`
                                group flex cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2.5 text-[11px] font-semibold transition-all duration-200 sm:px-3 sm:text-xs
                                ${isActiveGroup 
                                    ? isPublicTheme
                                        ? 'bg-[rgba(23,32,51,0.06)] text-[#7b5d18]'
                                        : 'bg-[rgba(255,255,255,0.08)] text-[var(--color-gold-300)]'
                                    : isPublicTheme
                                        ? 'text-[#60758b] hover:text-[#172033]'
                                        : 'text-[rgba(237,242,247,0.62)] hover:text-[var(--color-gold-300)]'}
                            `}
                        >
                            <CiSquarePlus className="h-4 w-4 flex-shrink-0 transition-transform group-hover:scale-110" />
                            <span className="flex-1 text-left">{group.label}</span>
                            <MdKeyboardArrowRight
                                className={`h-4 w-4 transition-transform duration-200 ${isExpanded ? 'rotate-90' : ''}`}
                            />
                        </button>

                        {isExpanded && (
                            <div className="flex flex-col gap-1 overflow-hidden pl-4 pt-1.5 transition-all duration-200 sm:pl-6">
                                {miniSubItems.map((item) => {
                                    const isActiveMiniSub = (section.key === currentSectionKey && normalizePathToken(group.label) === currentSubRoute && item.routeSegment === currentMiniRoute) || params.miniSubCurrentMenu === item.label;
                                    return (
                                        <button
                                            key={item.label}
                                            onClick={() => handleMiniSubClick(item, section.key, group.label)}
                                            className={`
                                                group flex cursor-pointer items-center gap-2 rounded-xl px-2 py-2 text-[11px] transition-all sm:px-2.5 sm:text-xs
                                                ${isActiveMiniSub 
                                                    ? isPublicTheme
                                                        ? 'bg-[rgba(196,155,64,0.14)] pl-3 font-semibold text-[#172033]'
                                                        : 'bg-[rgba(201,169,97,0.14)] pl-3 font-semibold text-white'
                                                    : isPublicTheme
                                                        ? 'text-[#60758b] hover:pl-3 hover:text-[#172033]'
                                                        : 'text-[rgba(237,242,247,0.62)] hover:pl-3 hover:text-white'}
                                            `}
                                        >
                                            <span className={`text-[8px] ${
                                                isActiveMiniSub
                                                    ? isPublicTheme ? 'text-[#7b5d18]' : 'text-[var(--color-gold-300)]'
                                                    : isPublicTheme ? 'text-[rgba(23,32,51,0.28)]' : 'text-[rgba(255,255,255,0.34)]'
                                            }`}>●</span>
                                            <span>{item.label}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                );
            })}

            {section.items?.map((item) => {
                const isActiveItem = (section.key === currentSectionKey && item.routeSegment === currentSubRoute) || params.subCurrentMenu === item.label;
                return (
                    <button
                        key={item.label}
                        onClick={() => handleSubMenuClick(item.label, section.key)}
                        className={`
                            group flex cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2.5 text-[11px] font-semibold transition-all sm:px-3 sm:text-xs
                            ${isActiveItem 
                                ? isPublicTheme
                                    ? 'bg-[rgba(23,32,51,0.06)] text-[#7b5d18]'
                                    : 'bg-[rgba(255,255,255,0.08)] text-[var(--color-gold-300)]'
                                : isPublicTheme
                                    ? 'text-[#60758b] hover:text-[#172033]'
                                    : 'text-[rgba(237,242,247,0.62)] hover:text-[var(--color-gold-300)]'}
                        `}
                    >
                        <CiSquarePlus className="h-4 w-4 flex-shrink-0 transition-transform group-hover:scale-110" />
                        <span className="flex-1 text-left">{item.label}</span>
                    </button>
                );
            })}
        </div>
    );

    const handleMenuClick = (section: MenuSection) => {
        const items = section.groups ? section.groups.map((group) => group.label) : (section.items ?? []).map((item) => item.label);
        params.setCurrentMenu(section.key);

        if (params.subContents?.menu === section.key) {
            setShowSubMenu(false);
            setTimeout(() => {
                params.setSubContents(null);
                setExpandedSubMenu(null);
                setMiniSubItems([]);
            }, 300);
        } else {
            params.setSubContents({ menu: section.key, items });
            setExpandedSubMenu(null);
            setMiniSubItems([]);
        }
    };

    return (
        <div className="flex flex-col gap-2.5 sm:gap-3">
            {/* Logo */}
            <div className={`mb-2 overflow-hidden rounded-[22px] p-4 sm:mb-3 sm:rounded-[28px] sm:p-5 ${
                isPublicTheme
                    ? "border border-[rgba(23,32,51,0.08)] bg-[linear-gradient(160deg,rgba(255,255,255,0.96),rgba(245,240,231,0.96))] shadow-[0_16px_36px_rgba(18,27,42,0.08)]"
                    : "border border-white/10 bg-[linear-gradient(160deg,rgba(9,26,48,0.96),rgba(10,68,88,0.94))] shadow-[0_28px_60px_rgba(1,10,24,0.42)]"
            }`}>
                <div className={`mb-3 flex items-center justify-center rounded-[18px] p-3 sm:mb-4 sm:rounded-[22px] sm:p-4 ${
                    isPublicTheme
                        ? "border border-[rgba(23,32,51,0.08)] bg-[radial-gradient(circle_at_top,rgba(196,155,64,0.18),transparent_55%),rgba(255,255,255,0.86)]"
                        : "border border-white/10 bg-[radial-gradient(circle_at_top,rgba(201,169,97,0.28),transparent_55%),rgba(255,255,255,0.05)]"
                }`}>
                    <img
                        src={companyLogo}
                        className={`h-12 w-auto rounded-[16px] border border-[rgba(23,32,51,0.12)] bg-[radial-gradient(circle_at_top,rgba(201,169,97,0.22),transparent_56%),linear-gradient(135deg,#12213a_0%,#1d3557_58%,#2b4a78_100%)] p-2 shadow-[0_12px_24px_rgba(17,25,40,0.16)] sm:h-16 sm:rounded-[18px] ${isPublicTheme ? "" : "drop-shadow-[0_14px_30px_rgba(0,0,0,0.38)]"}`}
                        alt="Company Logo"
                    />
                </div>
                <div className="text-left">
                    <p className={`text-[9px] font-semibold uppercase tracking-[0.26em] sm:text-[10px] sm:tracking-[0.32em] ${isPublicTheme ? "text-[#7d6217]" : "text-[rgba(255,255,255,0.56)]"}`}>Command center</p>
                    <p className={`mt-2 text-sm font-black sm:text-base ${isPublicTheme ? "text-[#172033]" : "text-white"}`}>Premium fund operations</p>
                    <p className={`mt-1 text-[11px] leading-4 sm:text-xs sm:leading-5 ${isPublicTheme ? "text-[#5d697e]" : "text-[rgba(255,255,255,0.7)]"}`}>Elegant control, fast navigation, and a calmer operator experience.</p>
                </div>
            </div>

            {/* Dashboard Link */}
            <button
                onClick={() => {
                    navigate("/main-app/dashboard");
                    params.setCurrentMenu("dashboard");
                    params.setSubCurrentMenu("dashboard");
                    params.setMiniSubCurrentMenu("dashboard");
                }}
                className={`
                    group flex cursor-pointer items-center gap-3 rounded-2xl px-3.5 py-3 text-sm font-semibold transition-all duration-300 sm:px-4 sm:py-3.5
                    ${params.currentMenu === "dashboard" 
                        ? isPublicTheme
                            ? 'bg-[linear-gradient(135deg,rgba(196,155,64,0.18),rgba(43,74,120,0.18))] text-[#172033] shadow-[0_12px_26px_rgba(18,27,42,0.08)] ring-1 ring-[rgba(196,155,64,0.18)]'
                            : 'bg-[linear-gradient(135deg,rgba(201,169,97,0.22),rgba(23,151,167,0.26))] text-white shadow-[0_18px_32px_rgba(9,25,44,0.22)] ring-1 ring-[rgba(201,169,97,0.24)]'
                        : isPublicTheme
                            ? 'text-[#4f5f74] hover:bg-[rgba(255,255,255,0.74)] hover:text-[#172033]'
                            : 'text-[rgba(237,242,247,0.76)] hover:bg-[rgba(255,255,255,0.08)] hover:text-white'}
                `}
            >
                <HiHome className="h-5 w-5 transition-transform group-hover:scale-110" />
                <span>Dashboard</span>
            </button>

            <div className={`my-2 h-px ${isPublicTheme ? "bg-[linear-gradient(90deg,transparent,rgba(23,32,51,0.12),transparent)]" : "bg-[linear-gradient(90deg,transparent,rgba(201,169,97,0.38),transparent)]"}`}></div>

            {/* Navigation Sections */}
            {visibleSections.map((section) => (
                <div key={section.key} className="mb-0">
                    <button
                        onClick={() => handleMenuClick(section)}
                        className={`
                            group flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3.5 py-3 text-sm font-semibold transition-all duration-300 sm:px-4 sm:py-3.5
                            ${params.currentMenu === section.key 
                                ? isPublicTheme
                                    ? 'bg-[linear-gradient(135deg,rgba(196,155,64,0.18),rgba(43,74,120,0.18))] text-[#172033] shadow-[0_12px_26px_rgba(18,27,42,0.08)] ring-1 ring-[rgba(196,155,64,0.18)]'
                                    : 'bg-[linear-gradient(135deg,rgba(201,169,97,0.22),rgba(23,151,167,0.26))] text-white shadow-[0_18px_32px_rgba(9,25,44,0.22)] ring-1 ring-[rgba(201,169,97,0.24)]'
                                : isPublicTheme
                                    ? 'text-[#4f5f74] hover:bg-[rgba(255,255,255,0.74)] hover:text-[#172033]'
                                    : 'text-[rgba(237,242,247,0.76)] hover:bg-[rgba(255,255,255,0.08)] hover:text-white'}
                        `}
                    >
                        <span className="transition-transform group-hover:scale-110">{section.icon}</span>
                        <span className="flex-1 text-left">{section.label}</span>
                    </button>
                    <div className="mt-1">
                        {renderSubMenu(section)}
                    </div>
                </div>
            ))}
        </div>
    );
}

function canViewItem(item: MenuLeaf, resourceAccess: Record<string, boolean>) {
    if (!item.resourceKey) {
        return true;
    }
    if (!(item.resourceKey in resourceAccess)) {
        return true;
    }
    return Boolean(resourceAccess[item.resourceKey]);
}

function normalizeResourceAccess(value: unknown) {
    const payload = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
    const resources = payload.resources && typeof payload.resources === "object"
        ? (payload.resources as Record<string, unknown>)
        : {};

    return Object.fromEntries(
        Object.entries(resources).map(([key, allowed]) => [key, Boolean(allowed)]),
    );
}

function normalizePathToken(value: string) {
    return value.trim().replace(/\s+/g, "-").toLowerCase();
}
