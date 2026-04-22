import { Route, Routes } from "react-router-dom";
import SignInPage from "../features/auth/pages/signIn";
import SignUpPage from "../features/auth/pages/signUp";
import HomePage from "../features/home/pages/home";
import MainApp from "../features/mainApp/pages/mainApp";
import ForgotPassword from "../features/auth/pages/forgotPassword";
import AboutPage from "../features/home/pages/about";
import Contacts from "../features/home/pages/contacts";
import VerifyEmailPage from "../features/auth/pages/verifyEmail";
import ResetPasswordPage from "../features/auth/pages/resetPassword";

// Dashboard
import DashboardPage from "../features/mainApp/components/dashboard/dashboard";

// ==================== MASTER SETUP ====================
import CountriesForm from "../features/mainApp/components/forms/master_setup/countries";
import CurrenciesForm from "../features/mainApp/components/forms/master_setup/currencies";
import BusinessCalendarForm from "../features/mainApp/components/forms/master_setup/business";
import SystemModulesForm from "../features/mainApp/components/forms/master_setup/system_modules";
import NumberSequencesForm from "../features/mainApp/components/forms/master_setup/number_sequences";
import SystemParametersForm from "../features/mainApp/components/forms/master_setup/system_parameters";

// ==================== USER CONTROL SETUP (ACCESS CONTROL) ====================
import RolesForm from "../features/mainApp/components/forms/access_control/roles";
import PermissionsForm from "../features/mainApp/components/forms/access_control/permissions";
import RolePermissionsForm from "../features/mainApp/components/forms/access_control/roles_permissions";
import UsersForm from "../features/mainApp/components/forms/access_control/user";
import UserSessionsForm from "../features/mainApp/components/forms/access_control/user_sessions";

// ==================== INVESTOR SETUP (ACCOUNT CONFIGURATION) ====================
import IdentificationTypesForm from "../features/mainApp/components/forms/account_configuration/identification_types";
import InvestorTypesForm from "../features/mainApp/components/forms/account_configuration/investor_types";
import DocumentTypesForm from "../features/mainApp/components/forms/account_configuration/document_types";
import RiskCategoriesForm from "../features/mainApp/components/forms/account_configuration/risk_categories";
import KycStatusesForm from "../features/mainApp/components/forms/account_configuration/kyc_statuses";
import InvestorStatusesForm from "../features/mainApp/components/forms/account_configuration/investor_statuses";
import AccountStatusesForm from "../features/mainApp/components/forms/account_configuration/account_statuses";

// ==================== TRANSACTIONS SETUP ====================
import TransactionTypesForm from "../features/mainApp/components/forms/transactions/transaction_types";
import TransactionStatusesForm from "../features/mainApp/components/forms/transactions/transaction_statuses";
import PaymentMethodsForm from "../features/mainApp/components/forms/transactions/payment_methods";

// ==================== FUNDS ====================
import FundsForm from "../features/mainApp/components/forms/funds/funds";
import FundShareClassesForm from "../features/mainApp/components/forms/funds/fund_share_classes";
import FundParametersForm from "../features/mainApp/components/forms/funds/fund_parameters";
import FundBankAccountsForm from "../features/mainApp/components/forms/funds/fund_bank_account";
import InvestmentAssetClassesForm from "../features/mainApp/components/forms/funds/investment_asset_classes";
import InvestmentInstrumentsForm from "../features/mainApp/components/forms/funds/investment_instruments";
import FundComplianceForm from "../features/mainApp/components/forms/funds/fund_compliance";

// ==================== INVESTOR MANAGEMENT ====================
import InvestorsForm from "../features/mainApp/components/forms/investor_management/investors";
import InvestorIdentificationsForm from "../features/mainApp/components/forms/investor_management/investor_identifications";
import InvestorBankAccountsForm from "../features/mainApp/components/forms/investor_management/investor_bank_accounts";
import InvestorContactsForm from "../features/mainApp/components/forms/investor_management/investor_contacts";
import InvestorNomineesForm from "../features/mainApp/components/forms/investor_management/investor_nominees";
import InvestorDocumentsForm from "../features/mainApp/components/forms/investor_management/investor_documents";
import InvestorAccountsForm from "../features/mainApp/components/forms/investor_management/investor_accounts";

// ==================== TRANSACTIONS MANAGEMENT ====================
import SubscriptionsForm from "../features/mainApp/components/forms/transactions/subscriptions";
import SubscriptionReceiptsForm from "../features/mainApp/components/forms/transactions/subscription_receipts";
import RedemptionsForm from "../features/mainApp/components/forms/transactions/redemptions";
import RedemptionPaymentsForm from "../features/mainApp/components/forms/transactions/redemption_payments";
import OperationsWorkQueue from "../features/mainApp/components/forms/transactions/operations_work_queue";
import TransactionApprovals from "../features/mainApp/components/forms/transactions/transaction_approvals";
import UnitLedgerForm from "../features/mainApp/components/forms/transactions/unit_ledger";
import InvestorHoldings from "../features/mainApp/components/forms/transactions/investor_holdings";
import BankStatementImport from "../features/mainApp/components/forms/transactions/BankStatementImport";
import InvestmentPortfolio from "../features/mainApp/components/forms/transactions/investment_portfolio";
import BankTransactionManagement from "../features/mainApp/components/forms/transactions/bank_transactions_management";
import GeneralLedger from "../features/mainApp/components/forms/transactions/general_ledger";
import AuditTrail from "../features/mainApp/components/forms/transactions/audit_trial";
import TradeOrdersForm from "../features/mainApp/components/forms/transactions/trade_orders";
import TreasuryLiquidityForecastForm from "../features/mainApp/components/forms/transactions/treasury_liquidity";
import FeeEngineForm from "../features/mainApp/components/forms/transactions/fee_engine";
import IncomeDistributionsForm from "../features/mainApp/components/forms/transactions/income_distributions";
import CorporateActionsForm from "../features/mainApp/components/forms/transactions/corporate_actions";

// ==================== NAV MANAGEMENT ====================
import NavCalculation from "../features/mainApp/components/forms/transactions/nav_calculation";

// ==================== ALLOCATION BATCHES ====================
import AllocationBatchesForm from "../features/mainApp/components/forms/investment_allocation/allocation_batches";

// ==================== ACCOUNT JOURNAL ====================
import ChartOfAccount from "../features/mainApp/components/forms/account_journal/chart_of_account";
import ManualJournalEntry from "../features/mainApp/components/forms/account_journal/manual_journal_entry";
import TrialBalance from "../features/mainApp/components/forms/account_journal/trial_balance";

// ==================== FUND PORTFOLIO ====================
import FundPortfolio from "../features/mainApp/components/forms/transactions/fund_portfolio";

// ==================== REPORTS ====================
import Reports from "../features/mainApp/components/forms/transactions/reports";
import ManagementRegulatoryReporting from "../features/mainApp/components/forms/transactions/management_regulatory_reporting";

// Profile
import ProfileForm from "../features/mainApp/components/profile_form";

export default function RoutesIndex() {
    return (
        <Routes>
            {/* Public Routes */}
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contacts" element={<Contacts />} />
            
            {/* Auth Routes */}
            <Route path="/login" element={<SignInPage />} />
            <Route path="/register" element={<SignUpPage />} />
            <Route path="/auth/sign-in" element={<SignInPage />} />
            <Route path="/auth/sign-up" element={<SignUpPage />} />
            <Route path="/auth/verify-email" element={<VerifyEmailPage />} />
            <Route path="/auth/forgot-password" element={<ForgotPassword />} />
            <Route path="/auth/reset-password" element={<ResetPasswordPage />} />
            
            {/* Main App with Nested Routes */}
            <Route path="/main-app" element={<MainApp />}>
                
                {/* Profile */}
                <Route path="profile" element={<ProfileForm />} />
                <Route path="settings" element={<ProfileForm />} />
                
                {/* Dashboard */}
                <Route index element={<DashboardPage />} />
                <Route path="dashboard" element={<DashboardPage />} />
                
                {/* ==================== SETUPS ==================== */}
                
                {/* Master Setup */}
                <Route path="setups/master-setup/countries" element={<CountriesForm />} />
                <Route path="setups/master-setup/currencies" element={<CurrenciesForm />} />
                <Route path="setups/master-setup/business-calendar" element={<BusinessCalendarForm />} />
                <Route path="setups/master-setup/system-modules" element={<SystemModulesForm />} />
                <Route path="setups/master-setup/number-sequences" element={<NumberSequencesForm />} />
                <Route path="setups/master-setup/system-parameters" element={<SystemParametersForm />} />
                
                {/* User Control Setup (Access Control) */}
                <Route path="setups/user-control-setup/roles" element={<RolesForm />} />
                <Route path="setups/user-control-setup/permissions" element={<PermissionsForm />} />
                <Route path="setups/user-control-setup/role-permissions" element={<RolePermissionsForm />} />
                <Route path="setups/user-control-setup/users" element={<UsersForm />} />
                <Route path="setups/user-control-setup/user-sessions" element={<UserSessionsForm />} />
                
                {/* Investor Setup (Account Configuration) */}
                <Route path="setups/investor-setup/document-types" element={<DocumentTypesForm />} />
                <Route path="setups/investor-setup/identification-types" element={<IdentificationTypesForm />} />
                <Route path="setups/investor-setup/investor-types" element={<InvestorTypesForm />} />
                <Route path="setups/investor-setup/risk-categories" element={<RiskCategoriesForm />} />
                <Route path="setups/investor-setup/kyc-statuses" element={<KycStatusesForm />} />
                <Route path="setups/investor-setup/investor-statuses" element={<InvestorStatusesForm />} />
                <Route path="setups/investor-setup/account-statuses" element={<AccountStatusesForm />} />
                
                {/* Transactions Setup */}
                <Route path="setups/transactions-setup/transaction-types" element={<TransactionTypesForm />} />
                <Route path="setups/transactions-setup/transaction-statuses" element={<TransactionStatusesForm />} />
                <Route path="setups/transactions-setup/payment-methods" element={<PaymentMethodsForm />} />
                
                {/* ==================== FUNDS ==================== */}
                <Route path="funds/funds" element={<FundsForm />} />
                <Route path="funds/fund-share-classes" element={<FundShareClassesForm />} />
                <Route path="funds/fund-parameters" element={<FundParametersForm />} />
                <Route path="funds/fund-bank-accounts" element={<FundBankAccountsForm />} />
                <Route path="funds/investment-asset-classes" element={<InvestmentAssetClassesForm />} />
                <Route path="funds/investment-instruments" element={<InvestmentInstrumentsForm />} />
                <Route path="funds/fund-compliance" element={<FundComplianceForm />} />
                <Route path="funds/fund-portfolio" element={<FundPortfolio />} />
                
                {/* ==================== INVESTOR MANAGEMENT ==================== */}
                <Route path="investor_management/investors" element={<InvestorsForm />} />
                <Route path="investor_management/investor-identifications" element={<InvestorIdentificationsForm />} />
                <Route path="investor_management/investor-bank-accounts" element={<InvestorBankAccountsForm />} />
                <Route path="investor_management/investor-contacts" element={<InvestorContactsForm />} />
                <Route path="investor_management/investor-nominees" element={<InvestorNomineesForm />} />
                <Route path="investor_management/investor-documents" element={<InvestorDocumentsForm />} />
                <Route path="investor_management/investor-accounts" element={<InvestorAccountsForm />} />
                
                {/* ==================== TRANSACTIONS MANAGEMENT ==================== */}
                <Route path="transactions_management/subscriptions" element={<SubscriptionsForm />} />
                <Route path="transactions_management/trade-orders" element={<TradeOrdersForm />} />
                <Route path="transactions_management/treasury-liquidity" element={<TreasuryLiquidityForecastForm />} />
                <Route path="transactions_management/fee-engine" element={<FeeEngineForm />} />
                <Route path="transactions_management/income-distributions" element={<IncomeDistributionsForm />} />
                <Route path="transactions_management/corporate-actions" element={<CorporateActionsForm />} />
                <Route path="transactions_management/subscription-receipts" element={<SubscriptionReceiptsForm />} />
                <Route path="transactions_management/redemptions" element={<RedemptionsForm />} />
                <Route path="transactions_management/redemption-payments" element={<RedemptionPaymentsForm />} />
                <Route path="transactions_management/operations-work-queue" element={<OperationsWorkQueue />} />
                <Route path="transactions_management/transaction-approvals" element={<TransactionApprovals />} />
                <Route path="transactions_management/unit-ledger" element={<UnitLedgerForm />} />
                <Route path="transactions_management/investor-holdings" element={<InvestorHoldings />} />
                <Route path="transactions_management/bank-statement" element={<BankStatementImport />} />
                <Route path="transactions_management/investment-portfolio" element={<InvestmentPortfolio />} />
                <Route path="transactions_management/bank-transactions-management" element={<BankTransactionManagement />} />
                <Route path="transactions_management/general-ledger" element={<GeneralLedger />} />
                <Route path="transactions_management/audit-trail" element={<AuditTrail />} />
                <Route path="investment_allocation/allocation-batches" element={<AllocationBatchesForm />} />
                
                {/* ==================== ACCOUNT JOURNAL ==================== */}
                <Route path="account_journal/chart-of-account" element={<ChartOfAccount />} />
                <Route path="account_journal/manual-journal-entry" element={<ManualJournalEntry />} />
                <Route path="account_journal/trial-balance" element={<TrialBalance />} />

                {/* ==================== NAV MANAGEMENT ==================== */}
                <Route path="nav_management/nav-calculation" element={<NavCalculation />} />
                <Route path="nav_management/fund-portfolio" element={<FundPortfolio />} />
                
                {/* ==================== REPORTS ==================== */}
                <Route path="reports/investor-statement" element={<Reports />} />
                <Route path="reports/management-regulatory-reporting" element={<ManagementRegulatoryReporting />} />
                <Route path="reports/transaction-history" element={<Reports />} />
                <Route path="reports/unit-balance-report" element={<Reports />} />
                <Route path="reports/subscription-report" element={<Reports />} />
                <Route path="reports/redemption-report" element={<Reports />} />
                <Route path="reports/nav-report" element={<Reports />} />
                <Route path="reports/portfolio-summary" element={<Reports />} />
                <Route path="reports/cash-bank-report" element={<Reports />} />
                <Route path="reports/general-ledger-report" element={<Reports />} />
                <Route path="reports/journal-entries-report" element={<Reports />} />
                <Route path="reports/holdings-as-of-report" element={<Reports />} />
                <Route path="reports/maturity-schedule-report" element={<Reports />} />
                
            </Route>
        </Routes>
    );
}