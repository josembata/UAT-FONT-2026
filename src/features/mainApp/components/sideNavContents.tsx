import { useEffect, useMemo, useState, type ReactNode } from "react";
import { HiHome, HiUser } from "react-icons/hi2";
import { MdKeyboardArrowRight, MdOutlineSettings } from "react-icons/md";
import { CiSquarePlus } from "react-icons/ci";
import { FaMoneyBills } from "react-icons/fa6";
import { RiFundsLine, RiRefund2Fill } from "react-icons/ri";
import { useNavigate } from "react-router-dom";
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
    const [showSubMenu, setShowSubMenu] = useState(false);
    const [activeMenu, setActiveMenu] = useState<string | null>(null);
    const [expandedSubMenu, setExpandedSubMenu] = useState<string | null>(null);
    const [miniSubItems, setMiniSubItems] = useState<MenuLeaf[]>([]);
    const [resourceAccess, setResourceAccess] = useState<Record<string, boolean>>({});
    const [accessLoaded, setAccessLoaded] = useState(false);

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
            } finally {
                if (isMounted) {
                    setAccessLoaded(true);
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
                flex w-full flex-col gap-0.5 overflow-hidden pl-4 capitalize transition-all duration-300 ease-in-out
                ${activeMenu === section.key && showSubMenu ? 'max-h-[1200px] opacity-100 translate-x-0' : 'max-h-0 opacity-0 -translate-x-2'}
            `}
        >
            {section.groups?.map((group) => {
                const isExpanded = expandedSubMenu === group.label;

                const isActiveGroup = params.subCurrentMenu === group.label;

                return (
                    <div key={group.label} className="flex flex-col">
                        <button
                            onClick={() => handleSubMenuClick(group.label, section.key)}
                            className={`
                                group flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-all duration-200
                                ${isActiveGroup 
                                    ? 'text-purple-600' 
                                    : 'text-slate-600 hover:text-purple-600'}
                            `}
                        >
                            <CiSquarePlus className="h-4 w-4 flex-shrink-0 transition-transform group-hover:scale-110" />
                            <span className="flex-1 text-left">{group.label}</span>
                            <MdKeyboardArrowRight
                                className={`h-4 w-4 transition-transform duration-200 ${isExpanded ? 'rotate-90' : ''}`}
                            />
                        </button>

                        {isExpanded && (
                            <div className="flex flex-col gap-1 overflow-hidden pl-6 pt-1.5 transition-all duration-200">
                                {miniSubItems.map((item) => {
                                    const isActiveMiniSub = params.miniSubCurrentMenu === item.label;
                                    return (
                                        <button
                                            key={item.label}
                                            onClick={() => handleMiniSubClick(item, section.key, group.label)}
                                            className={`
                                                group flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-xs transition-all
                                                ${isActiveMiniSub 
                                                    ? 'text-purple-600 font-semibold pl-3' 
                                                    : 'text-slate-600 hover:text-purple-600 hover:pl-3'}
                                            `}
                                        >
                                            <span className={`text-[8px] ${isActiveMiniSub ? 'text-purple-600' : 'text-purple-400'}`}>●</span>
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
                const isActiveItem = params.subCurrentMenu === item.label;
                return (
                    <button
                        key={item.label}
                        onClick={() => handleSubMenuClick(item.label, section.key)}
                        className={`
                            group flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-all
                            ${isActiveItem 
                                ? 'text-purple-600' 
                                : 'text-slate-600 hover:text-purple-600'}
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
        <div className="flex flex-col gap-2">
            {/* Logo */}
            <div className="mb-6 flex items-center justify-center rounded-2xl bg-gradient-to-br from-purple-600 via-pink-600 to-purple-700 p-5 shadow-xl shadow-purple-500/50 pulse-glow">
                <img src={companyLogo} className="h-16 w-auto drop-shadow-2xl" alt="Company Logo" />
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
                    group flex cursor-pointer items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-all duration-300
                    ${params.currentMenu === "dashboard" 
                        ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-lg shadow-purple-500/50 scale-105' 
                        : 'text-slate-700 hover:bg-gradient-to-r hover:from-purple-50 hover:to-pink-50 hover:text-purple-700 hover:shadow-md hover:scale-105'}
                `}
            >
                <HiHome className="h-5 w-5 transition-transform group-hover:scale-110" />
                <span>Dashboard</span>
            </button>

            <div className="my-3 h-px bg-gradient-to-r from-transparent via-purple-300 to-transparent"></div>

            {/* Navigation Sections */}
            {!accessLoaded ? (
                <div className="flex items-center justify-center py-12">
                    <div className="h-8 w-8 animate-spin rounded-full border-3 border-purple-200 border-t-purple-600 shadow-lg"></div>
                </div>
            ) : (
                visibleSections.map((section) => (
                    <div key={section.key} className="mb-0">
                        <button
                            onClick={() => handleMenuClick(section)}
                            className={`
                                group flex w-full cursor-pointer items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-all duration-300
                                ${params.currentMenu === section.key 
                                    ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-lg shadow-purple-500/50 scale-105' 
                                    : 'text-slate-700 hover:bg-gradient-to-r hover:from-purple-50 hover:to-pink-50 hover:text-purple-700 hover:shadow-md hover:scale-105'}
                            `}
                        >
                            <span className="transition-transform group-hover:scale-110">{section.icon}</span>
                            <span className="flex-1 text-left">{section.label}</span>
                        </button>
                        <div className="mt-1">
                            {renderSubMenu(section)}
                        </div>
                    </div>
                ))
            )}
        </div>
    );
}

function canViewItem(item: MenuLeaf, resourceAccess: Record<string, boolean>) {
    if (!item.resourceKey) {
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