// import { Route, Routes } from "react-router-dom";
// import AboutPage from "../features/home/pages/aboutpage";
// import SignInPage from "../features/auth/pages/signIn";
// import SignUpPage from "../features/auth/pages/signUp";
// import HomePage from "../features/home/pages/homePage";
// import BasicInfoForm from "../features/auth/components/forms/basicInfoForm";
// import KYCForm from "../features/auth/components/forms/kycForm";
// import BankAccountsForm from "../features/auth/components/forms/bankAccountsForm";
// import ContactsForm from "../features/auth/components/forms/contactsForm";
// import NomineesForm from "../features/auth/components/forms/nomineesForm";
// import DocumentsForm from "../features/auth/components/forms/documentsForm";
// import AccountOpeningForm from "../features/auth/components/forms/accountOpeningForm";
// import MainApp from "../features/mainApp/pages/mainApp";

// export default function RoutesIndex(){

//     return(
//         <Routes>
//             <Route path="/" element={<HomePage/>} />
//             <Route path="/about" element={<AboutPage/>} />
//             <Route path="/auth/sign-in" element={<SignInPage />} />
//             <Route path="/auth/sign-up" element={<SignUpPage />} >

//                {/* Nested sign-Up Investor steps */}
//                 <Route path="basic-info" element={<BasicInfoForm />} />
//                 <Route path="kyc" element={<KYCForm />} />
//                 <Route path="bank-accounts" element={<BankAccountsForm />} />
//                 <Route path="contacts" element={<ContactsForm />} />
//                 <Route path="nominees" element={<NomineesForm />} />
//                 <Route path="documents" element={<DocumentsForm />} />
//                 <Route path="account-opening" element={<AccountOpeningForm />}/>
                
//             </Route>
//             <Route path="/main-app" element={<MainApp/>}/>
//         </Routes>
//     );
// }