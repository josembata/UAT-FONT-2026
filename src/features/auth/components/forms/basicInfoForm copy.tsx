import { useState } from "react";
import { useLocation } from "react-router-dom";

export default function BasicInfoForm(){

    const location = useLocation();

    const lastPartOfURL = location.pathname.split("/").pop();

    //Name section states *******************
    const [ investorType,setInvestorType] = useState<string | null>(null);
    const [firstName ,setFirstName] = useState<string>('');
    const [lastName, setLastName] = useState<string>('');
    const [companyName, setCompanyName] = useState<string | null>(null);
    //End *******************************

    //Personal Info states **********************
    const [, setGender] = useState<string>('');
    const [, setDateOfBirth] = useState<string>('');
    const [, setDateOfIncorporation] = useState<string>('');
    //End *****************

    //Location states **********************
    const [, setCountry] = useState<string>('');
    const [, setNationality] = useState<string>('');
    //End *****************

    //Contact Info states **********************
    const [, setMobileNumber] = useState<string>('');
    const [, setAlternatePhone] = useState<string>('');
    const [, setEmail] = useState<string>('');
    const [, setWebsite] = useState<string>('');
    //End *****************

    //Address states **********************
    const [, setPhysicalAddress] = useState<string>('');
    const [, setPostalAddress] = useState<string>('');
    const [, setCity] = useState<string>('');
    const [, setPostalCode] = useState<string>('');
    //End *****************

    //Risk / Compliance states **********************
    const [, setRiskCategory] = useState<string>('');
    const [, setIsPep] = useState<string>('no');
    const [, setIsSanctioned] = useState<string>('no');
    //End *****************

    //Financial Background states **********************
    const [, setSourceOfFunds] = useState<string>('');
    const [, setOccupation] = useState<string>('');
    const [, setEmployerName] = useState<string>('');
    //End *****************

    if (lastPartOfURL != 'basic-info'){
        return
    } 

    const investor_type_ids = [
        { id:1, type :'Individual' },
        { id: 2, type: 'Company' }
    ];

    return(
        <div>
            <form style={{display:'flex', flexDirection:'column', gap:'20px'}}>

                {/* Investor type input*/}
                <div style={{borderBottom:'1px sold black', padding:'20px', display:' flex', flexDirection:'column', gap:'10px'}}>
                    <label>Select Investor type</label>
                    <select name="investor_type" style={{cursor:'pointer'}} onChange={(e)=>setInvestorType(e.target.value)}>
                        {
                            investor_type_ids.map((row, index)=>(
                                <option key={index} value={row.type}>
                                    {row.type}
                                </option>
                            ))
                        }
                    </select>
                </div>

                {/* Name section inputs*/}
                <div style={{borderBottom:'1px sold black', padding:'20px', display:' flex', flexDirection:'column', gap:'10px'}}>
                    {
                        investorType !== 'Company' 
                        ? 
                        <>
                            <div>
                                <label>First name </label>
                                <input type="text" onChange={(e)=>setFirstName(e.target.value)}/>
                            </div>
                            <div>
                                <label>Middle name </label>
                                <input type="text"/>
                            </div> 
                            <div>
                                <label>Last name </label>
                                <input type="text" onChange={(e)=>setLastName(e.target.value)}/>
                            </div>
                        </>  
                        :
                        <div>
                            <label>Company name </label>
                            <input type="text" onChange={(e)=>setCompanyName(e.target.value)}/>
                        </div>
                    } 
                    <div>
                        <label>Display name </label>
                        <span>
                            {
                                investorType === 'Company' ? companyName :
                                firstName +" "+ lastName
                            }
                        </span>
                    </div>                   
                </div>

                {/* Personal Info */}
                <div style={{borderBottom:'1px sold black', padding:'20px', display:' flex', flexDirection:'column', gap:'10px'}}>
                    <label>Gender</label>
                    <select onChange={(e)=>setGender(e.target.value)}>
                        <option value={'male'}>male</option>
                        <option value={'female'}>female</option>
                    </select>

                    {
                        investorType === "Company" 
                        ?
                        <div>
                            <label>Date of Incorporation </label>
                            <input type="date" onChange={(e)=>setDateOfIncorporation(e.target.value)}/>
                        </div>
                        :
                        <div>
                            <label>Date of Birth </label>
                            <input type="date" onChange={(e)=>setDateOfBirth(e.target.value)}/>    
                        </div>
                    }
                </div>

                {/* Location */}
                <div style={{borderBottom:'1px sold black', padding:'20px', display:' flex', flexDirection:'column', gap:'10px'}}>
                    <select onChange={(e)=>setCountry(e.target.value)}>
                    <option value="">Select Country</option>
                    <option value="1">Tanzania</option>
                    <option value="2">Kenya</option>
                    </select>

                    <select onChange={(e)=>setNationality(e.target.value)}>
                    <option value="">Select Nationality</option>
                    <option value="1">Tanzanian</option>
                    <option value={'2'}>Kenyan</option>
                    </select>
                </div>

                {/* Contact Info */}
                <div style={{borderBottom:'1px sold black', padding:'20px', display:' flex', flexDirection:'column', gap:'10px'}}>
                    <label>Mobile Number</label>
                    <input type="text" onChange={(e)=>setMobileNumber(e.target.value)}/>

                    <label>Alternate Phone</label>
                    <input type="text" onChange={(e)=>setAlternatePhone(e.target.value)}/>

                    <label>Email</label>
                    <input type="email" onChange={(e)=>setEmail(e.target.value)}/>

                    <label>Website</label>
                    <input type="text" onChange={(e)=>setWebsite(e.target.value)}/>
                </div>

                {/* Address */}
                <div style={{borderBottom:'1px sold black', padding:'20px', display:' flex', flexDirection:'column', gap:'10px'}}>
                    <label>Physical Address</label>
                    <input type="text" onChange={(e)=>setPhysicalAddress(e.target.value)}/>

                    <label>Postal Address</label>
                    <input type="text" onChange={(e)=>setPostalAddress(e.target.value)}/>

                    <label>City</label>
                    <input type="text" onChange={(e)=>setCity(e.target.value)}/>

                    <label>Postal Code</label>
                    <input type="text" onChange={(e)=>setPostalCode(e.target.value)}/>
                </div>

                {/* Risk / Compliance */}
                <div style={{borderBottom:'1px sold black', padding:'20px', display:' flex', flexDirection:'column', gap:'10px'}}>
                    <label>Risk Category</label>
                    <select onChange={(e)=>setRiskCategory(e.target.value)}>
                    <option value="">Select Risk Category</option>
                    <option value="1">Low</option>
                    <option value="2">Medium</option>
                    <option value="3">High</option>
                    </select>

                    <label>Politically Exposed Person (PEP)</label>
                    <select onChange={(e)=>setIsPep(e.target.value)}>
                        <option value="no">No</option>
                        <option value="yes">Yes</option>
                    </select>

                    <label>Sanctioned</label>
                    <select onChange={(e)=>setIsSanctioned(e.target.value)}>
                        <option value="no">No</option>
                        <option value="yes">Yes</option>
                    </select>
                </div>

                {/* Financial Background */}
                <div style={{padding:'20px', display:' flex', flexDirection:'column', gap:'10px'}}>
                    <label>Source of Funds</label>
                    <select onChange={(e)=>setSourceOfFunds(e.target.value)}>
                    <option value="">Select Source</option>
                    <option value="salary">Salary</option>
                    <option value="business">Business Income</option>
                    <option value="investment">Investment</option>
                    <option value="inheritance">Inheritance</option>
                    <option value="other">Other</option>
                    </select>

                    {/* Show only if "Other" */}
                    {/* <input type="text" placeholder="Specify source" /> */}

                    <label>Occupation</label>
                    <input type="text" onChange={(e)=>setOccupation(e.target.value)}/>

                    <label>Employer Name</label>
                    <input type="text" onChange={(e)=>setEmployerName(e.target.value)}/>
                </div>

            </form>
        </div>
    )
}