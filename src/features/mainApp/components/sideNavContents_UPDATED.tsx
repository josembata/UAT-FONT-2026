import { HiHome, HiUser } from "react-icons/hi2";
import { MdOutlineSettings} from "react-icons/md";
import { useState, useEffect } from "react";
import { CiSquarePlus } from "react-icons/ci";
import { FaMoneyBills, FaUserGear } from "react-icons/fa6";
import { SiOpenaccess } from "react-icons/si";
import { RiRefund2Fill } from "react-icons/ri";
import { useNavigate } from "react-router-dom";
import companyLogo from '/favicon.svg';

interface Props {
    params: {
        currentMenu: string,
        setCurrentMenu: (arg: string) => void,
        subCurrentMenu: string | null,
        setSubCurrentMenu: (arg: string) => void,
        subContents: SubContentType | null,
        setSubContents: (arg: SubContentType | null) => void
    }
}

interface SubContentType {
    menu: string;
    items: any[];
}

export default function SideNavContents({ params }: Props) {

    const navigate = useNavigate();
    const [localSubContents, setLocalSubContents] = useState<any[]>([]);
    const [showSubMenu, setShowSubMenu] = useState(false);
    const [activeMenu, setActiveMenu] = useState<string | null>(null);

    // Keep local subContents for animation
    useEffect(() => {
        if (params.subContents) {
            setLocalSubContents(params.subContents.items);
            setActiveMenu(params.subContents.menu);
            setShowSubMenu(true);
        } else if (activeMenu) {
            // Trigger closing animation
            setShowSubMenu(false);
            const timer = setTimeout(() => {
                setLocalSubContents([]);
                setActiveMenu(null);
            }, 300); // match CSS transition
            return () => clearTimeout(timer);
        }
    }, [params.subContents]);

    const renderSubMenu = (menu: string) => (
        <div
            style={{
                width: '100%',
                display: 'flex',
                flexDirection: 'column',
                gap: '15px',
                justifyContent: 'center',
                padding: '0px 15px 0px 25px',
                textTransform: 'capitalize',
                maxHeight: activeMenu === menu && showSubMenu ? `${localSubContents.length * 40}px` : '0px',
                opacity: activeMenu === menu && showSubMenu ? 1 : 0,
                transform: activeMenu === menu && showSubMenu ? 'translateX(0)' : 'translateX(-10px)',
                transition: 'opacity 0.3s ease, transform 0.3s ease, max-height 0.3s ease',
                overflow: 'hidden',
            }}
        >
            {localSubContents.map((content, i) => (
                <span key={i} style={{ fontSize: '14px', display: 'flex', gap: '7px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <CiSquarePlus />
                    <span
                        onClick={() => {
                            // Convert "business calendar" to "business-calendar" for URL
                            const routePath = content.replace(/\s+/g, '-').toLowerCase();
                            const mainMenuPath = params.subContents?.menu.replace(/\s+/g, '_').toLowerCase();
                            navigate(`/main-app/${mainMenuPath}/${routePath}`);
                            params.setSubCurrentMenu(content);
                        }}
                        style={{ cursor: 'pointer' }}
                    >
                        {content}
                    </span>
                </span>
            ))}
        </div>
    );

    const handleMenuClick = (menu: string, items: string[]) => {
        params.setCurrentMenu(menu);

        if (params.subContents?.menu === menu) {
            // Trigger closing animation first
            setShowSubMenu(false);
            setTimeout(() => params.setSubContents(null), 300); // wait for animation
        } else {
            params.setSubContents({ menu, items });
        }
    }

    return (
        <div style={{ display: 'flex', gap: '10px', flexDirection: 'column' }}>

            {/* Company Logo */}
            <div style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                marginBottom: '30px'
            }}
            >
                <img src={companyLogo} width={"70px"} height={"70px"} alt="Company Logo" />
            </div>

            {/* Dashboard */}
            <div style={{ cursor: 'pointer', display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}
                onClick={() => {
                    navigate('/main-app/dashboard');
                    params.setCurrentMenu('dashboard');
                    params.setSubCurrentMenu('dashboard');
                }}
                className={params.currentMenu === "dashboard" ? 'sColor' : 'lColor1'}>
                <HiHome style={{ fontSize: 15, position: 'relative', top: 2 }} />
                <span style={{ fontSize: "15px" }}>Dashboard</span>
            </div>
            <section className="sColor" style={{ marginBottom: '20px' }}></section>

            {/* Transactions management */}

            <div style={{ cursor: 'pointer', display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}
                onClick={() => handleMenuClick('transactions_management', [
                        "subscriptions",
                        "subscription receipts",
                        "redemptions",
                        "redemption payments",
                        "transaction approvals",
                        "unit ledger",
                        "investor holdings",
                        "bank statement",
                        "investment portfolio",
                        "bank transactions management",
                        "general ledger",
                        "audit trail",
                ])}
                className={params.currentMenu === "transactions_management" ? 'sColor' : 'lColor1'}>
                <MdOutlineSettings style={{ fontSize: 16, position: 'relative', top: 2 }} />
                <span style={{ fontSize: "15px" }}>Transactions Management</span>
            </div>
            <section
                className="sColor"
                style={{ marginBottom: '20px' }}
            >
                {renderSubMenu('transactions_management')}
            </section>

            {/* Investor management */}
            <div style={{ cursor: 'pointer', display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}
                onClick={() => handleMenuClick('investor_management', [
                    "investors",
                    "investor identifications",
                    "investor bank accounts",
                    "investor contacts",
                    "investor nominees",
                    "investor documents",
                    "investor accounts"
                ])}
                className={params.currentMenu === "investor_management" ? 'sColor' : 'lColor1'}>
                <HiUser style={{ fontSize: 16, position: 'relative', top: 2 }} />
                <span style={{ fontSize: "15px" }}>Investor Management</span>
            </div>
            <section className="sColor" style={{ marginBottom: '20px' }}>{renderSubMenu('investor_management')}</section>
            
            {/* Nav Management */}
            <div style={{ cursor: 'pointer', display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}
                onClick={() => handleMenuClick('nav_management', [
                    "nav calculation",
                    "nav portfolio",
                ])}
                className={params.currentMenu === "nav_management" ? 'sColor' : 'lColor1'}>
                <RiRefund2Fill style={{ fontSize: 17, position: 'relative', top: 2 }} />
                <span style={{ fontSize: "15px" }}>Nav management</span>
            </div>
            <section
                className="sColor"
                style={{ marginBottom: '20px' }}
            >
                {renderSubMenu('nav_management')}
            </section>

            {/* Nav Management */}
            <div style={{ cursor: 'pointer', display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}
                onClick={() => handleMenuClick('reports', [
                    "investor statement",
                    "transaction history",
                    "unit balance report",
                    "subscription report",
                    "redemption report",
                    "NAV report",
                    "portfolio summary",
                    "cash-bank report",
                ])}
                className={params.currentMenu === "reports" ? 'sColor' : 'lColor1'}>
                <RiRefund2Fill style={{ fontSize: 17, position: 'relative', top: 2 }} />
                <span style={{ fontSize: "15px" }}>Reports</span>
            </div>
            <section
                className="sColor"
                style={{ marginBottom: '20px' }}
            >
                {renderSubMenu('reports')}
            </section>

            {/* Fund Management */}
            <div style={{ cursor: 'pointer', display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}
                onClick={() => handleMenuClick('funds', [
                    "funds",
                    "fund parameters",
                    "fund bank accounts",
                ])}
                className={params.currentMenu === "funds" ? 'sColor' : 'lColor1'}>
                <RiRefund2Fill style={{ fontSize: 17, position: 'relative', top: 2 }} />
                <span style={{ fontSize: "15px" }}>Fund Management</span>
            </div>
            <section
                className="sColor"
                style={{ marginBottom: '20px' }}
            >
                {renderSubMenu('funds')}
            </section>

            {/* Setups */}
            <div style={{ cursor: 'pointer', display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}
                onClick={() => handleMenuClick('setups', [
                    "user control setup", // from access control
                    "master setup", //same as it is
                    "investor setup", // changed from account configuration
                    "transactions setup", // from transaction (only top 3 sub menus included)
                ])}
                className={params.currentMenu === "setups" ? 'sColor' : 'lColor1'}>
                <RiRefund2Fill style={{ fontSize: 17, position: 'relative', top: 2 }} />
                <span style={{ fontSize: "15px" }}>Setups</span>
            </div>
            <section
                className="sColor"
                style={{ marginBottom: '20px' }}
            >
                {renderSubMenu('setups')}
            </section>
/****************************THE END *********************************** */
            {/* Access Control */}
            <div style={{ cursor: 'pointer', display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}
                onClick={() => handleMenuClick('access_control', [
                    "roles",
                    "permissions",
                    "role permissions",
                    "users",
                    "user sessions",
                ])}
                className={params.currentMenu === "access_control" ? 'sColor' : 'lColor1'}>
                <SiOpenaccess style={{ fontSize: 15, position: 'relative', top: 2 }} />
                <span style={{ fontSize: "15px" }}>Access control</span>
            </div>
            <section
                className="sColor"
                style={{ marginBottom: '20px' }}
            >
                {renderSubMenu('access_control')}
            </section>

            {/* Account Configurations */}
            <div style={{ cursor: 'pointer', display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}
                onClick={() => handleMenuClick('account_configuration', [
                    "document types",
                    "identification types",
                    "investor types",
                    "risk categories",
                    "kyc statuses",
                    "investor statuses",
                    "account statuses",
                ])}
                className={params.currentMenu === "account_configuration" ? 'sColor' : 'lColor1'}>
                <FaUserGear style={{ fontSize: 16, position: 'relative', top: 2 }} />
                <span style={{ fontSize: "15px" }}>Investor Configuration</span>
            </div>
            <section className="sColor" style={{ marginBottom: '20px' }}>{renderSubMenu('account_configuration')}</section>

            {/* Transactions */}
            <div
                style={{
                    cursor: 'pointer',
                    display: 'flex',
                    gap: '12px',
                    alignItems: 'center',
                    flexWrap: 'wrap'
                }}
                onClick={() =>
                    handleMenuClick('transactions', [
                        "transaction types",
                        "transaction statuses",
                        "payment methods",
                        "subscriptions",
                        "subscription receipts",
                        "redemptions",
                        "redemption payments",
                        "transaction approvals",
                        "unit ledger",
                        "investor holdings",
                        "bank statement",
                        "nav calculation",
                        "investment portfolio",
                        "bank transactions management",
                        "general ledger",
                        "audit trail",
                        "reports",
                    ])
                }
                className={params.currentMenu === "transactions" ? 'sColor' : 'lColor1'}
            >
                <FaMoneyBills style={{ fontSize: 15, position: 'relative', top: 2 }} />
                <span style={{ fontSize: "15px" }}>Transactions</span>
            </div>

            <section className="sColor" style={{ marginBottom: '20px' }}>
                {renderSubMenu('transactions')}
            </section>

        </div>
    )
}