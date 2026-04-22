import { useState } from "react";
import { useLocation } from "react-router-dom";

interface Prop{
    step_progress_status : string
}

export default function BasicInfoForm({step_progress_status}: Prop) {

    const location = useLocation();
    const lastPartOfURL = location.pathname.split("/").pop();

    if ((step_progress_status === "completed") && (lastPartOfURL === 'basic-info')) {
        return <div>This step is already completed.</div>;
    }

    if ((step_progress_status === "pending") && (lastPartOfURL === 'basic-info')) {
        return <div>Please complete all the previous steps before attempting this one.</div>;
    }
        
    if (lastPartOfURL !== 'basic-info') return;

    // Name section
    const [investorType, setInvestorType] = useState<string | null>(null);
    const [firstName, setFirstName] = useState<string>('');
    const [lastName, setLastName] = useState<string>('');
    const [companyName, setCompanyName] = useState<string | null>(null);

    // Personal Info
    const [, setGender] = useState<string>('');
    const [, setDateOfBirth] = useState<string>('');
    const [, setDateOfIncorporation] = useState<string>('');

    // Location
    const [, setCountry] = useState<string>('');
    const [, setNationality] = useState<string>('');

    // Contact Info
    const [, setMobileNumber] = useState<string>('');
    const [, setAlternatePhone] = useState<string>('');
    const [, setEmail] = useState<string>('');
    const [, setWebsite] = useState<string>('');

    // Address
    const [, setPhysicalAddress] = useState<string>('');
    const [, setPostalAddress] = useState<string>('');
    const [, setCity] = useState<string>('');
    const [, setPostalCode] = useState<string>('');

    // Risk / Compliance
    const [, setRiskCategory] = useState<string>('');
    const [, setIsPep] = useState<string>('no');
    const [, setIsSanctioned] = useState<string>('no');

    // Financial Background
    const [, setSourceOfFunds] = useState<string>('');
    const [, setOccupation] = useState<string>('');
    const [, setEmployerName] = useState<string>('');

    // Dummy data
    const investorTypes = [
        { id: 1, type: 'Individual' },
        { id: 2, type: 'Company' }
    ];

    return (
        <div>
            <form style={{ display: 'flex', gap: '20px', flexWrap:'wrap', width:'100%'}}>

                {/* Investor Type */}
                <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '10px', width:'40%' }}>
                    <label className="label">Select Investor Type</label>
                    <select className="select dbColor" onChange={(e) => setInvestorType(e.target.value)}>
                        <option value="">Select Type</option>
                        {investorTypes.map((row, index) => (
                            <option key={index} value={row.type}>{row.type}</option>
                        ))}
                    </select>
                </div>

                {/* Name Section */}
                <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '10px', width:'40%' }}>
                    {investorType !== 'Company' ? (
                        <>
                            <div style={{display:'flex', flexDirection:'column', gap:'10px'}}>
                                <label className="label">First Name</label>
                                <input className="input dbColor" type="text" onChange={(e) => setFirstName(e.target.value)} />
                            </div>
                            <div style={{display:'flex', flexDirection:'column', gap:'10px'}}>
                                <label className="label">Middle Name</label>
                                <input className="input dbColor" type="text" />
                            </div>
                            <div style={{display:'flex', flexDirection:'column', gap:'10px'}}>
                                <label className="label">Last Name</label>
                                <input className="input dbColor" type="text" onChange={(e) => setLastName(e.target.value)} />
                            </div>
                        </>
                    ) : (
                        <div style={{display:'flex', flexDirection:'column', gap:'10px'}}>
                            <label className="label">Company Name</label>
                            <input className="input dbColor" type="text" onChange={(e) => setCompanyName(e.target.value)} />
                        </div>
                    )}
                    <div style={{display:'flex', flexDirection:'column', gap:'10px'}}>
                        <label className="label">Display Name</label>
                        <span style={{height:'40px'}}
                        className="input dbColor">{investorType === 'Company' ? companyName : `${firstName} ${lastName}`}</span>
                    </div>
                </div>

                <span className="formBoundary dbColor"></span>

                {/* Personal Info */}
                <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '10px', width:'40%' }}>
                    <label className="label">Gender</label>
                    <select className="select dbColor" onChange={(e) => setGender(e.target.value)}>
                        <option value="">Select Gender</option>
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                    </select>

                    {investorType === 'Company' ? (
                        <div  style={{display:'flex', flexDirection:'column', gap:'10px'}}>
                            <label className="label">Date of Incorporation</label>
                            <input className="input dbColor" type="date" onChange={(e) => setDateOfIncorporation(e.target.value)} />
                        </div>
                    ) : (
                        <div  style={{display:'flex', flexDirection:'column', gap:'10px'}}>
                            <label className="label">Date of Birth</label>
                            <input className="input dbColor" type="date" onChange={(e) => setDateOfBirth(e.target.value)} />
                        </div>
                    )}
                </div>

                {/* Location */}
                <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '10px', width:'40%' }}>
                    <label className="label">Country</label>
                    <select className="select dbColor" onChange={(e) => setCountry(e.target.value)}>
                        <option value="">Select Country</option>
                        <option value="Tanzania">Tanzania</option>
                        <option value="Kenya">Kenya</option>
                    </select>

                    <label className="label">Nationality</label>
                    <select className="select dbColor" onChange={(e) => setNationality(e.target.value)}>
                        <option value="">Select Nationality</option>
                        <option value="Tanzanian">Tanzanian</option>
                        <option value="Kenyan">Kenyan</option>
                    </select>
                </div>

                <span className="formBoundary dbColor"></span>

                {/* Contact Info */}
                <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '10px', width:'40%' }}>
                    <label className="label">Mobile Number</label>
                    <input className="input dbColor" type="text" onChange={(e) => setMobileNumber(e.target.value)} />

                    <label className="label">Alternate Phone</label>
                    <input className="input dbColor" type="text" onChange={(e) => setAlternatePhone(e.target.value)} />

                    <label className="label">Email</label>
                    <input className="input dbColor" type="email" onChange={(e) => setEmail(e.target.value)} />

                    <label className="label">Website</label>
                    <input className="input dbColor" type="text" onChange={(e) => setWebsite(e.target.value)} />
                </div>

                {/* Address */}
                <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '10px', width:'40%' }}>
                    <label className="label">Physical Address</label>
                    <input className="input dbColor" type="text" onChange={(e) => setPhysicalAddress(e.target.value)} />

                    <label className="label">Postal Address</label>
                    <input className="input dbColor" type="text" onChange={(e) => setPostalAddress(e.target.value)} />

                    <label className="label">City</label>
                    <input className="input dbColor" type="text" onChange={(e) => setCity(e.target.value)} />

                    <label className="label">Postal Code</label>
                    <input className="input dbColor" type="text" onChange={(e) => setPostalCode(e.target.value)} />
                </div>

                <span className="formBoundary dbColor"></span>

                {/* Risk / Compliance */}
                <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '10px', width:'40%' }}>
                    <label className="label">Risk Category</label>
                    <select className="select dbColor" onChange={(e) => setRiskCategory(e.target.value)}>
                        <option value="">Select Risk Category</option>
                        <option value="Low">Low</option>
                        <option value="Medium">Medium</option>
                        <option value="High">High</option>
                    </select>

                    <label className="label">Politically Exposed Person (PEP)</label>
                    <select className="select dbColor" onChange={(e) => setIsPep(e.target.value)}>
                        <option value="no">No</option>
                        <option value="yes">Yes</option>
                    </select>

                    <label className="label">Sanctioned</label>
                    <select className="select dbColor" onChange={(e) => setIsSanctioned(e.target.value)}>
                        <option value="no">No</option>
                        <option value="yes">Yes</option>
                    </select>
                </div>

                {/* Financial Background */}
                <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '10px', width:'40%' }}>
                    <label className="label">Source of Funds</label>
                    <select className="select dbColor" onChange={(e) => setSourceOfFunds(e.target.value)}>
                        <option value="">Select Source</option>
                        <option value="salary">Salary</option>
                        <option value="business">Business Income</option>
                        <option value="investment">Investment</option>
                        <option value="inheritance">Inheritance</option>
                        <option value="other">Other</option>
                    </select>

                    <label className="label">Occupation</label>
                    <input className="input dbColor" type="text" onChange={(e) => setOccupation(e.target.value)} />

                    <label className="label">Employer Name</label>
                    <input className="input dbColor" type="text" onChange={(e) => setEmployerName(e.target.value)} />
                </div>

                <button className="submit lColor1 pbColor">Save</button>

            </form>
        </div>
    )
}