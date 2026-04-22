import AccountOpeningForm from "../components/forms/accountOpeningForm";
import BankAccountsForm from "../components/forms/bankAccountsForm";
import BasicInfoForm from "../components/forms/basicInfoForm";
import ContactsForm from "../components/forms/contactsForm";
import DocumentsForm from "../components/forms/documentsForm";
import KYCForm from "../components/forms/kycForm";
import NomineesForm from "../components/forms/nomineesForm";
import SideNavContainer from "../components/sideNavContainer";
import SignUpSideNavContents from "../components/signUpSideNavContents";

export default function SignUpPage(){

    //I will get data-object that checks user sign_up progress right here is it, But now lets use a dummy object 

    // Dummy progress object
    const user_signUp_progress = {
        "basic-info": "current",
        "kyc": "current",
        "bank-accounts": "pending",
        "contacts": "pending",
        "nominees": "pending",
        "documents": "pending",
        "account-opening": "pending",
    };

    return(
        <div style={{display:'flex', flexWrap:'wrap', width:'100vw'}}>
            <SideNavContainer>
                <SignUpSideNavContents user_signUp_progress={user_signUp_progress}/>
            </SideNavContainer>
            <div style={{padding:'20px', width: 'calc(100vw - 230px)'}}> 
                {/* We display forms dynamically at this div */}
                <BasicInfoForm step_progress_status={user_signUp_progress["basic-info"]}/>
                <KYCForm step_progress_status={user_signUp_progress["kyc"]}/>
                <BankAccountsForm step_progress_status={user_signUp_progress["bank-accounts"]}/>
                <ContactsForm step_progress_status={user_signUp_progress["contacts"]}/>
                <NomineesForm step_progress_status={user_signUp_progress["nominees"]}/>
                <DocumentsForm step_progress_status={user_signUp_progress["documents"]}/>
                <AccountOpeningForm step_progress_status={user_signUp_progress["account-opening"]}/>
            </div>
        </div>
    )
}