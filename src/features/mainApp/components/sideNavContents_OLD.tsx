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

            {/* Master Setup */}

            {/* Transactions management */}
                {/**
                 * 
                 * 
                 */}
            {/** Investor management */}
            {/** Nav management */}
                {/** Nav calculation */}
                {/** Portfolio */}
            {/** Reports */}
               {/** All reports here */}
                
            {/** Fund management */}

            {/** Setup */}
               {/** Master Setup */}
               {/** User Control Setup */}
               {/** Transaction Setup */}
               {/** Investor Setup */}
                  {/** transaction types and transaction statuses and payment methods */}

            <div style={{ cursor: 'pointer', display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}
                onClick={() => handleMenuClick('master_setup', [
                    "countries",
                    "currencies",
                    "business calendar",
                    "system modules",
                    "system parameters",
                    "number sequences"
                ])}
                className={params.currentMenu === "master_setup" ? 'sColor' : 'lColor1'}>
                <MdOutlineSettings style={{ fontSize: 16, position: 'relative', top: 2 }} />
                <span style={{ fontSize: "15px" }}>Master Setup</span>
            </div>
            <section
                className="sColor"
                style={{ marginBottom: '20px' }}
            >
                {renderSubMenu('master_setup')}
            </section>

            {/* Funding */}
            <div style={{ cursor: 'pointer', display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}
                onClick={() => handleMenuClick('funds', [
                    "funds",
                    "fund parameters",
                    "fund bank accounts",
                ])}
                className={params.currentMenu === "funds" ? 'sColor' : 'lColor1'}>
                <RiRefund2Fill style={{ fontSize: 17, position: 'relative', top: 2 }} />
                <span style={{ fontSize: "15px" }}>Funding</span>
            </div>
            <section
                className="sColor"
                style={{ marginBottom: '20px' }}
            >
                {renderSubMenu('funds')}
            </section>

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