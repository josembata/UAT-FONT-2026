import BusinessCalendarForm from "./forms/master_setup/business"
import CountriesForm from "./forms/master_setup/countries"
import CurrenciesForm from "./forms/master_setup/currencies"
import FundBankAccountsForm from "./forms/funds/fund_bank_account"
import FundParametersForm from "./forms/funds/fund_parameters"
import FundsForm from "./forms/funds/funds"
import NumberSequencesForm from "./forms/master_setup/number_sequences"
import PermissionsForm from "./forms/access_control/permissions"
import RolesForm from "./forms/access_control/roles"
import RolePermissionsForm from "./forms/access_control/roles_permissions"
import SystemModulesForm from "./forms/master_setup/system_modules"
import SystemParametersForm from "./forms/master_setup/system_parameters"
import UsersForm from "./forms/access_control/user"
import UserSessionsForm from "./forms/access_control/user_sessions"
import { HiBars3 } from "react-icons/hi2"
import { IoSettingsOutline, IoSparklesOutline } from "react-icons/io5"
import { BsPatchQuestion } from "react-icons/bs"
import IdentificationTypesForm from "./forms/account_configuration/identification_types"
import InvestorTypesForm from "./forms/account_configuration/investor_types"
import DocumentTypesForm from "./forms/account_configuration/document_types"
import RiskCategoriesForm from "./forms/account_configuration/risk_categories"
import KycStatusesForm from "./forms/account_configuration/kyc_statuses"
import InvestorStatusesForm from "./forms/account_configuration/investor_statuses"
import AccountStatusesForm from "./forms/account_configuration/account_statuses"
import InvestorsForm from "./forms/investor_management/investors"
import InvestorIdentificationsForm from "./forms/investor_management/investor_identifications"
import InvestorNomineesForm from "./forms/investor_management/investor_nominees"
import InvestorContactsForm from "./forms/investor_management/investor_contacts"
import InvestorDocumentsForm from "./forms/investor_management/investor_documents"
import InvestorBankAccountsForm from "./forms/investor_management/investor_bank_accounts"
import PaymentMethodsForm from "./forms/transactions/payment_methods"
import TransactionTypesForm from "./forms/transactions/transaction_types"
import TransactionStatusesForm from "./forms/transactions/transaction_statuses"
import SubscriptionsForm from "./forms/transactions/subscriptions"
import SubscriptionReceiptsForm from "./forms/transactions/subscription_receipts"
import RedemptionsForm from "./forms/transactions/redemptions"
import RedemptionPaymentsForm from "./forms/transactions/redemption_payments"
import TransactionApprovals from "./forms/transactions/transaction_approvals"
import DashboardPage from "./dashboard/dashboard"
import { useState } from "react"
import Overlay from "./forms/overlay"
import ProfileForm from "./profile_form"
import UnitLedgerForm from "./forms/transactions/unit_ledger"
import InvestorHoldings from "./forms/transactions/investor_holdings"
import InvestorAccountsForm from "./forms/investor_management/investor_accounts"
import BankStatementImport from "./forms/transactions/BankStatementImport"
import NavCalculation from "./forms/transactions/nav_calculation"
import InvestmentPortfolio from "./forms/transactions/investment_portfolio"
import BankTransactionManagement from "./forms/transactions/bank_transactions_management"
import GeneralLedger from "./forms/transactions/general_ledger"
import AuditTrail from "./forms/transactions/audit_trial"
import Reports from "./forms/transactions/reports"

interface Props{
    params : {
        currentMenu: string,
        setCurrentMenu: (arg: string) => void,
        subCurrentMenu: string | null,
        setSubCurrentMenu: (arg: string) => void,
    }
}

export default function FormsBody({params}: Props){

    const [menu, setMenu] = useState(false);
    const [profile, setProfile] = useState(false);

    return(
        <div style={{padding:'0px', width: 'calc(100vw - 230px)', display:'flex', flexDirection:'column', gap:'20px', paddingBottom:'30px'}}>
            <div
               style={{width:'100%', height:'fit-content', boxShadow:'1px 0.5px 10px rgba(0,0,0,0.5)', display:'flex', flexWrap:'wrap'}}
            >
                <div style={{
                    width:'50%', 
                    border:'1px solid blu', 
                    display:'flex', 
                    alignItems:'center', 
                    padding:'10px 20px',
                    gap:'20px'  
                    }}
                >
                    <span style={{fontSize:'25px'}}>
                        <HiBars3/>
                    </span>
                    <span style={{
                        fontWeight:900, 
                        fontSize:'20px', 
                        letterSpacing:'0.7px',
                        fontFamily:'system-ui',
                        position:'relative',
                        top:'-2px'
                        }}>
                        ALPHA FUNDS
                    </span>
                </div>
                <div style={{
                    width:'50%', 
                    display:'flex', 
                    justifyContent:"flex-end", 
                    border:'1px solid re', 
                    alignItems:'center',  
                    padding:'10px 20px',
                    gap:'20px' 
                    }}
                >

                    <div style={{fontSize:'25px'}}>
                        <BsPatchQuestion/>
                    </div>

                    <div style={{fontSize:'25px'}}>
                        <IoSettingsOutline/>
                    </div>

                    <div style={{fontSize:'25px'}}>
                        <IoSparklesOutline/>
                    </div>

                    <div style={{
                            width:'fit-content',
                            height:'fit-content',
                            borderRadius:'50%', 
                            boxShadow:'1px 0.5px 5px rgba(0,0,0,0.5)', justifyContent:'center', 
                            alignItems:'center', 
                            padding:'9px 14px',
                            fontWeight:900,
                            fontFamily:'ui-rounded',
                            position:'relative',
                            top:'-2px',
                            cursor:'pointer'
                        }}
                        className="sbColor"
                        onClick={()=>setMenu(!menu)}
                    >
                        LJ
                    </div>
                    {
                        menu? 
                    <div style={{
                        padding:'15px',
                        borderRadius:'10px',
                        display:'flex',
                        flexDirection:'column',
                        gap:'12px',
                        position:'absolute',
                        backgroundColor:'white',
                        boxShadow:'1px 1px 40px #ccc',
                        top:'50px',
                        fontSize:'13px',
                        zIndex:5
                    }}>
                        <span style={{fontWeight:700, fontSize:'15px'}}>
                            Leon Jackson
                        </span>
                        <span style={{fontWeight:200, fontSize:'14px', marginBottom:'20px'}}>
                            jack@gmail.com
                        </span>
                        <span style={{
                            cursor:'pointer',
                            padding:'7px 0px',
                            borderBottom:'1px solid #ccc'
                        }}
                            onClick={()=>{setProfile(!profile); setMenu(false);}}
                        >
                            Profile
                        </span>
                        <span style={{
                            cursor:'pointer',
                            padding:'7px 0px',
                            borderBottom:'1px solid #ccc'
                        }}
                        onClick={()=> {params.setCurrentMenu('dashboard'); params.setSubCurrentMenu('dashboard'); setMenu(false)}
                            /*navigation('/main-app/dashboard')*/
                        }
                        >
                            Dashboard
                        </span>
                        <span style={{
                            cursor:'pointer',
                            padding:'7px 0px',
                            borderBottom:'1px solid #ccc'
                        }}
                            onClick={()=> {
                                setMenu(false)
                            }}
                        >
                            Logout
                        </span>

                    </div> :
                    ""
                    }

                </div>

                {
                    profile ? 
                    <div>
                        <div onClick={()=>{
                            setMenu(false); 
                            setProfile(false)}
                        }>
                            <Overlay/>
                        </div>
                        <ProfileForm/>
                    </div>    
                    : ""         

                }

            </div>
            {
                // **************** DASHBOARD ****************** //
                params.subCurrentMenu === "dashboard" ? <DashboardPage/> :

                // **************** MASTER SETUP *************** //
                params.subCurrentMenu === "countries" ? <CountriesForm/> :
                params.subCurrentMenu === "currencies" ? <CurrenciesForm/> : 
                params.subCurrentMenu === "business calendar" ? <BusinessCalendarForm/> : 
                params.subCurrentMenu === "system modules" ? <SystemModulesForm/> :
                params.subCurrentMenu === "number sequences" ? <NumberSequencesForm/> : 
                params.subCurrentMenu === "system parameters" ? <SystemParametersForm/> : 

                // *************** ACCESS CONTROL ***************** //
                params.subCurrentMenu === "roles" ? <RolesForm/> :
                params.subCurrentMenu === "role permissions" ? <RolePermissionsForm/> : 
                params.subCurrentMenu === "permissions" ? <PermissionsForm/> : 
                params.subCurrentMenu === "users" ? <UsersForm/> : 
                params.subCurrentMenu === "user sessions" ? <UserSessionsForm/> :

                // **************** FUNDS ********************* //
                params.subCurrentMenu === "funds" ? <FundsForm/> :
                params.subCurrentMenu === "fund parameters" ? <FundParametersForm/> : 
                params.subCurrentMenu === "fund bank accounts" ? <FundBankAccountsForm/> :
                
                // **************** ACCOUNT CONFIGURATION ********************* //
                params.subCurrentMenu === "identification types" ? <IdentificationTypesForm/> :
                params.subCurrentMenu === "investor types" ? <InvestorTypesForm/> :
                params.subCurrentMenu === "document types"  ? <DocumentTypesForm/> : 
                params.subCurrentMenu === "risk categories" ? <RiskCategoriesForm/> :
                params.subCurrentMenu === "kyc statuses" ? <KycStatusesForm/> :
                params.subCurrentMenu === "investor statuses"  ? <InvestorStatusesForm/> : 
                params.subCurrentMenu === "account statuses" ? <AccountStatusesForm/> :
        
                // **************** INVESTOR MANAGEMENT ********************* //
                params.subCurrentMenu === "investors" ? <InvestorsForm/> :
                params.subCurrentMenu === "investor identifications" ? <InvestorIdentificationsForm/> :
                params.subCurrentMenu === "investor bank accounts"  ? <InvestorBankAccountsForm/> : 
                params.subCurrentMenu === "investor contacts" ? <InvestorContactsForm/> :
                params.subCurrentMenu === "investor nominees" ? <InvestorNomineesForm/> :
                params.subCurrentMenu === "investor documents" ? <InvestorDocumentsForm/> :
                params.subCurrentMenu === "investor accounts" ? <InvestorAccountsForm/> :
                
                // ******************  TRANSACTIONS ******************** //
                params.subCurrentMenu === "transaction types" ? <TransactionTypesForm /> :
                params.subCurrentMenu === "transaction statuses" ? <TransactionStatusesForm /> :
                params.subCurrentMenu === "payment methods" ? <PaymentMethodsForm /> :

                params.subCurrentMenu === "subscriptions" ? <SubscriptionsForm /> :
                params.subCurrentMenu === "subscription receipts" ? <SubscriptionReceiptsForm /> :

                params.subCurrentMenu === "redemptions" ? <RedemptionsForm /> :
                params.subCurrentMenu === "unit ledger" ? <UnitLedgerForm/> :
                params.subCurrentMenu === "investor holdings" ? <InvestorHoldings/> :
                params.subCurrentMenu === "redemption payments" ? <RedemptionPaymentsForm /> :

                params.subCurrentMenu === "transaction approvals" ? <TransactionApprovals /> :

                params.subCurrentMenu === "nav calculation" ? <NavCalculation /> :

                params.subCurrentMenu === "investment portfolio" ? <InvestmentPortfolio /> :

                params.subCurrentMenu === "bank transactions management" ? <BankTransactionManagement /> :

                params.subCurrentMenu === "general ledger" ? <GeneralLedger /> :

                params.subCurrentMenu === "audit trail" ? <AuditTrail /> :

                params.subCurrentMenu === "reports" ? <Reports /> :

                params.subCurrentMenu === "bank statement" ? <BankStatementImport /> :
                ""
            }
        </div>
    )
}