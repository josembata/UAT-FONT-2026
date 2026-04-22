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

// Master Setup
import CountriesForm from "../features/mainApp/components/forms/master_setup/countries";
import CurrenciesForm from "../features/mainApp/components/forms/master_setup/currencies";
import BusinessCalendarForm from "../features/mainApp/components/forms/master_setup/business";
import SystemModulesForm from "../features/mainApp/components/forms/master_setup/system_modules";
import NumberSequencesForm from "../features/mainApp/components/forms/master_setup/number_sequences";
import SystemParametersForm from "../features/mainApp/components/forms/master_setup/system_parameters";

// Access Control
import RolesForm from "../features/mainApp/components/forms/access_control/roles";
import PermissionsForm from "../features/mainApp/components/forms/access_control/permissions";
import RolePermissionsForm from "../features/mainApp/components/forms/access_control/roles_permissions";
import UsersForm from "../features/mainApp/components/forms/access_control/user";
import UserSessionsForm from "../features/mainApp/components/forms/access_control/user_sessions";

// Funds
import FundsForm from "../features/mainApp/components/forms/funds/funds";
import FundParametersForm from "../features/mainApp/components/forms/funds/fund_parameters";
import FundBankAccountsForm from "../features/mainApp/components/forms/funds/fund_bank_account";

// Account Configuration
import IdentificationTypesForm from "../features/mainApp/components/forms/account_configuration/identification_types";
import InvestorTypesForm from "../features/mainApp/components/forms/account_configuration/investor_types";
import DocumentTypesForm from "../features/mainApp/components/forms/account_configuration/document_types";
import RiskCategoriesForm from "../features/mainApp/components/forms/account_configuration/risk_categories";
import KycStatusesForm from "../features/mainApp/components/forms/account_configuration/kyc_statuses";
import InvestorStatusesForm from "../features/mainApp/components/forms/account_configuration/investor_statuses";
import AccountStatusesForm from "../features/mainApp/components/forms/account_configuration/account_statuses";

// Investor Management
import InvestorsForm from "../features/mainApp/components/forms/investor_management/investors";
import InvestorIdentificationsForm from "../features/mainApp/components/forms/investor_management/investor_identifications";
import InvestorBankAccountsForm from "../features/mainApp/components/forms/investor_management/investor_bank_accounts";
import InvestorContactsForm from "../features/mainApp/components/forms/investor_management/investor_contacts";
import InvestorNomineesForm from "../features/mainApp/components/forms/investor_management/investor_nominees";
import InvestorDocumentsForm from "../features/mainApp/components/forms/investor_management/investor_documents";
import InvestorAccountsForm from "../features/mainApp/components/forms/investor_management/investor_accounts";

// Transactions
import TransactionTypesForm from "../features/mainApp/components/forms/transactions/transaction_types";
import TransactionStatusesForm from "../features/mainApp/components/forms/transactions/transaction_statuses";
import PaymentMethodsForm from "../features/mainApp/components/forms/transactions/payment_methods";
import SubscriptionsForm from "../features/mainApp/components/forms/transactions/subscriptions";
import SubscriptionReceiptsForm from "../features/mainApp/components/forms/transactions/subscription_receipts";
import RedemptionsForm from "../features/mainApp/components/forms/transactions/redemptions";
import RedemptionPaymentsForm from "../features/mainApp/components/forms/transactions/redemption_payments";
import TransactionApprovals from "../features/mainApp/components/forms/transactions/transaction_approvals";
import UnitLedgerForm from "../features/mainApp/components/forms/transactions/unit_ledger";
import InvestorHoldings from "../features/mainApp/components/forms/transactions/investor_holdings";
import BankStatementImport from "../features/mainApp/components/forms/transactions/BankStatementImport";
import NavCalculation from "../features/mainApp/components/forms/transactions/nav_calculation";
import InvestmentPortfolio from "../features/mainApp/components/forms/transactions/investment_portfolio";
import BankTransactionManagement from "../features/mainApp/components/forms/transactions/bank_transactions_management";
import GeneralLedger from "../features/mainApp/components/forms/transactions/general_ledger";
import AuditTrail from "../features/mainApp/components/forms/transactions/audit_trial";
import Reports from "../features/mainApp/components/forms/transactions/reports";
// Add this import at the top
import ProfileForm from "../features/mainApp/components/profile_form";

export default function RoutesIndex() {
    return (
        <Routes>
            {/* Public Routes */}
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contacts" element={<Contacts />} />
            
            {/* Auth Routes */}
            <Route path="/auth/sign-in" element={<SignInPage />} />
            <Route path="/auth/sign-up" element={<SignUpPage />} />
            <Route path="/auth/verify-email" element={<VerifyEmailPage />} />
            <Route path="/auth/forgot-password" element={<ForgotPassword />} />
            <Route path="/auth/reset-password" element={<ResetPasswordPage />} />
            
            {/* Main App with Nested Routes */}
            <Route path="/main-app" element={<MainApp />}>
                {/** User Profile */}
                <Route path="profile" element={<ProfileForm />} />
                {/* Dashboard */}
                <Route index element={<DashboardPage />} />
                <Route path="dashboard" element={<DashboardPage />} />
                
                {/* Master Setup */}
                <Route path="master_setup/countries" element={<CountriesForm />} />
                <Route path="master_setup/currencies" element={<CurrenciesForm />} />
                <Route path="master_setup/business-calendar" element={<BusinessCalendarForm />} />
                <Route path="master_setup/system-modules" element={<SystemModulesForm />} />
                <Route path="master_setup/number-sequences" element={<NumberSequencesForm />} />
                <Route path="master_setup/system-parameters" element={<SystemParametersForm />} />
                
                {/* Access Control */}
                <Route path="access_control/roles" element={<RolesForm />} />
                <Route path="access_control/permissions" element={<PermissionsForm />} />
                <Route path="access_control/role-permissions" element={<RolePermissionsForm />} />
                <Route path="access_control/users" element={<UsersForm />} />
                <Route path="access_control/user-sessions" element={<UserSessionsForm />} />
                
                {/* Funds */}
                <Route path="funds/funds" element={<FundsForm />} />
                <Route path="funds/fund-parameters" element={<FundParametersForm />} />
                <Route path="funds/fund-bank-accounts" element={<FundBankAccountsForm />} />
                
                {/* Account Configuration */}
                <Route path="account_configuration/identification-types" element={<IdentificationTypesForm />} />
                <Route path="account_configuration/investor-types" element={<InvestorTypesForm />} />
                <Route path="account_configuration/document-types" element={<DocumentTypesForm />} />
                <Route path="account_configuration/risk-categories" element={<RiskCategoriesForm />} />
                <Route path="account_configuration/kyc-statuses" element={<KycStatusesForm />} />
                <Route path="account_configuration/investor-statuses" element={<InvestorStatusesForm />} />
                <Route path="account_configuration/account-statuses" element={<AccountStatusesForm />} />
                
                {/* Investor Management */}
                <Route path="investor_management/investors" element={<InvestorsForm />} />
                <Route path="investor_management/investor-identifications" element={<InvestorIdentificationsForm />} />
                <Route path="investor_management/investor-bank-accounts" element={<InvestorBankAccountsForm />} />
                <Route path="investor_management/investor-contacts" element={<InvestorContactsForm />} />
                <Route path="investor_management/investor-nominees" element={<InvestorNomineesForm />} />
                <Route path="investor_management/investor-documents" element={<InvestorDocumentsForm />} />
                <Route path="investor_management/investor-accounts" element={<InvestorAccountsForm />} />
                
                {/* Transactions */}
                <Route path="transactions/transaction-types" element={<TransactionTypesForm />} />
                <Route path="transactions/transaction-statuses" element={<TransactionStatusesForm />} />
                <Route path="transactions/payment-methods" element={<PaymentMethodsForm />} />
                <Route path="transactions/subscriptions" element={<SubscriptionsForm />} />
                <Route path="transactions/subscription-receipts" element={<SubscriptionReceiptsForm />} />
                <Route path="transactions/redemptions" element={<RedemptionsForm />} />
                <Route path="transactions/redemption-payments" element={<RedemptionPaymentsForm />} />
                <Route path="transactions/transaction-approvals" element={<TransactionApprovals />} />
                <Route path="transactions/unit-ledger" element={<UnitLedgerForm />} />
                <Route path="transactions/investor-holdings" element={<InvestorHoldings />} />
                <Route path="transactions/bank-statement" element={<BankStatementImport />} />
                <Route path="transactions/nav-calculation" element={<NavCalculation />} />
                <Route path="transactions/investment-portfolio" element={<InvestmentPortfolio />} />
                <Route path="transactions/bank-transactions-management" element={<BankTransactionManagement />} />
                <Route path="transactions/general-ledger" element={<GeneralLedger />} />
                <Route path="transactions/audit-trail" element={<AuditTrail />} />
                <Route path="transactions/reports" element={<Reports />} />
            </Route>
        </Routes>
    );
}