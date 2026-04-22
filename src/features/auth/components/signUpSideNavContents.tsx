import { useState } from "react";
import { FaUser } from "react-icons/fa6";
import { useLocation, useNavigate } from "react-router-dom";

interface Props{
    user_signUp_progress: {
        "basic-info": string,
        "kyc": string,
        "bank-accounts": string,
        "contacts": string,
        "nominees": string,
        "documents": string,
        "account-opening": string, 
    }
}

export default function SignUpSideNavContents({user_signUp_progress}: Props){

    const location = useLocation();
    const activeStep = location.pathname.split("/").pop() || "basic-info";
    const navigate = useNavigate();

    const [activeLink, setActiveLink] = useState<string>(activeStep);

    return(
        <div style={{display:'flex', gap:'20px', flexDirection:'column', paddingLeft:'10px', fontSize:'14px'}}>
            <div 
            style={{display:'flex', gap:'12px', alignItems:'center', padding:'5px 8px', borderRadius:'40px 0px 0px 40px', cursor:'pointer'}} 
            className={
                    activeLink === 'basic-info' 
                ? 
                    "sColor sbColor" 
                :
                    user_signUp_progress["basic-info"] === 'completed'
                ?
                    "lColor1 lbColor1"
                : 
                    "sColor"
            }  
            onClick={()=>{setActiveLink('basic-info'); navigate('/auth/sign-up/basic-info');}}
            >
                <span style={{padding:'8px 12px', borderRadius:'50%'}} 
                className={ activeLink === 'basic-info' ? "pbColor sColor" : "sbColor pColor"}>
                    <FaUser/>
                </span>
                <span className={
                    activeLink === "basic-info" ?
                     "pColor" 
                     :
                     user_signUp_progress["basic-info"] === 'completed' ? 
                     'pColor' 
                     :
                     "sColor"}>
                    Basic Info
                </span>
            </div>
            <div 
            style={{display:'flex', gap:'12px', alignItems:'center', padding:'5px 8px', borderRadius:'40px 0px 0px 40px', cursor:'pointer'}} 
            className={activeLink === 'kyc' ? "sColor sbColor" : "sColor"}  
            onClick={()=>{setActiveLink('kyc');  navigate('/auth/sign-up/kyc');}}
            >
                <span style={{padding:'8px 12px', borderRadius:'50%'}} 
                className={ 
                    activeLink === 'kyc' ? "pbColor sColor" : "sbColor pColor"
                }>
                    <FaUser/>
                </span>
                <span className={activeLink === "kyc" ? "pColor" : "sColor"}>KYC & Identification</span>
            </div>
            <div 
            style={{display:'flex', gap:'12px', alignItems:'center', padding:'5px 8px', borderRadius:'40px 0px 0px 40px', cursor:'pointer'}} 
            className={activeLink === 'bank-accounts' ? "sColor sbColor" : "sColor"}  
            onClick={()=>{setActiveLink('bank-accounts'); ;  navigate('/auth/sign-up/bank-accounts');}}
            >
                <span style={{padding:'8px 12px', borderRadius:'50%'}} 
                className={ activeLink === 'bank-accounts' ? "pbColor sColor" : "sbColor pColor"}>
                    <FaUser/>
                </span>
                <span className={activeLink === "bank-accounts" ? "pColor" : "sColor"}>Bank Accounts</span>
            </div>
            <div 
            style={{display:'flex', gap:'12px', alignItems:'center', padding:'5px 8px', borderRadius:'40px 0px 0px 40px', cursor:'pointer'}} 
            className={activeLink === 'contacts' ? "sColor sbColor" : "sColor"}  
            onClick={()=>{setActiveLink('contacts'); navigate('/auth/sign-up/contacts');}}
            >
                <span style={{padding:'8px 12px', borderRadius:'50%'}} 
                className={ activeLink === 'contacts' ? "pbColor sColor" : "sbColor pColor"}>
                    <FaUser/>
                </span>
                <span className={activeLink === "contacts" ? "pColor" : "sColor"}>Contacts</span>
            </div>
            <div 
            style={{display:'flex', gap:'12px', alignItems:'center', padding:'5px 8px', borderRadius:'40px 0px 0px 40px', cursor:'pointer'}} 
            className={activeLink === 'nominees' ? "sColor sbColor" : "sColor"}  
            onClick={()=>{setActiveLink('nominees'); navigate('/auth/sign-up/nominees');}}
            >
                <span style={{padding:'8px 12px', borderRadius:'50%'}} 
                className={ activeLink === 'nominees' ? "pbColor sColor" : "sbColor pColor"}>
                    <FaUser/>
                </span>
                <span className={activeLink === "nominees" ? "pColor" : "sColor"}>Nominees</span>
            </div>
            <div 
            style={{display:'flex', gap:'12px', alignItems:'center', padding:'5px 8px', borderRadius:'40px 0px 0px 40px', cursor:'pointer'}} 
            className={activeLink === 'documents' ? "sColor sbColor" : "sColor"}  
            onClick={()=>{setActiveLink('documents');  navigate('/auth/sign-up/documents'); }}
            >
                <span style={{padding:'8px 12px', borderRadius:'50%'}} 
                className={ activeLink === 'documents' ? "pbColor sColor" : "sbColor pColor"}>
                    <FaUser/>
                </span>
                <span className={activeLink === "documents" ? "pColor" : "sColor"}>Documents</span>
            </div>
            <div 
            style={{display:'flex', gap:'12px', alignItems:'center', padding:'5px 8px', borderRadius:'40px 0px 0px 40px', cursor:'pointer'}} 
            className={activeLink === 'account-opening' ? "sColor sbColor" : "sColor"}  
            onClick={()=>{setActiveLink('account-opening');  navigate('/auth/sign-up/account-opening');}}
            >
                <span style={{padding:'8px 12px', borderRadius:'50%'}} 
                className={ activeLink === 'account-opening' ? "pbColor sColor" : "sbColor pColor"}>
                    <FaUser/>
                </span>
                <span className={activeLink === "account-opening" ? "pColor" : "sColor"}>Account Opening</span>
            </div>
        </div>
    )
}