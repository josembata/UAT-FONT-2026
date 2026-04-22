import { useState } from "react";
import { useLocation } from "react-router-dom";

interface Props{
    step_progress_status: string
}

export default function AccountOpeningForm({step_progress_status}: Props){

    const location = useLocation();
    const lastPartOfURL = location.pathname.split("/").pop();

    // Account states *******************
    const [, setFund] = useState<string>('');
    const [, setAccountStatus] = useState<string>('');
    const [, setOpenedDate] = useState<string>('');
    const [, setClosedDate] = useState<string>('');
    const [, setSettlementAccount] = useState<string>('');
    const [, setTaxExempt] = useState<boolean>(false);
    const [, setWithholdingTax] = useState<number>(0);
    //End *******************************


    if ((step_progress_status === "completed") && (lastPartOfURL === 'account-opening')) {
        return <div>This step is already completed.</div>;
    }

    if ((step_progress_status === "pending") && (lastPartOfURL === 'account-opening') ) {
        return <div>Please complete all the previous steps before attempting this one.</div>;
    }

    if (lastPartOfURL != 'account-opening'){
        return
    } 

    // Dummy API data
    const funds = [
        { id: 1, name: 'Alpha Equity Fund' },
        { id: 2, name: 'Alpha Income Fund' }
    ];

    const account_statuses = [
        { id: 1, status: 'Active' },
        { id: 2, status: 'Pending' },
        { id: 3, status: 'Closed' }
    ];

    const bank_accounts = [
        { id: 1, name: 'CRDB - 123456' },
        { id: 2, name: 'NMB - 987654' }
    ];

    return(
        <div>
            <form style={{display:'flex', flexDirection:'column', gap:'20px'}}>

                {/* Fund Selection */}
                <div style={{padding:'20px', display:'flex', flexDirection:'column', gap:'10px'}}>
                    <label>Fund</label>
                    <select onChange={(e)=>setFund(e.target.value)}>
                        <option value="">Select Fund</option>
                        {
                            funds.map((row, index)=>(
                                <option key={index} value={row.id}>
                                    {row.name}
                                </option>
                            ))
                        }
                    </select>
                </div>

                {/* Account Status */}
                <div style={{padding:'20px', display:'flex', flexDirection:'column', gap:'10px'}}>
                    <label>Account Status</label>
                    <select onChange={(e)=>setAccountStatus(e.target.value)}>
                        <option value="">Select Status</option>
                        {
                            account_statuses.map((row, index)=>(
                                <option key={index} value={row.id}>
                                    {row.status}
                                </option>
                            ))
                        }
                    </select>
                </div>

                {/* Dates */}
                <div style={{padding:'20px', display:'flex', flexDirection:'column', gap:'10px'}}>
                    
                    <div>
                        <label>Opened Date</label>
                        <input type="date" onChange={(e)=>setOpenedDate(e.target.value)} />
                    </div>

                    <div>
                        <label>Closed Date</label>
                        <input type="date" onChange={(e)=>setClosedDate(e.target.value)} />
                    </div>

                </div>

                {/* Settlement Account */}
                <div style={{padding:'20px', display:'flex', flexDirection:'column', gap:'10px'}}>
                    <label>Settlement Bank Account</label>
                    <select onChange={(e)=>setSettlementAccount(e.target.value)}>
                        <option value="">Select Account</option>
                        {
                            bank_accounts.map((row, index)=>(
                                <option key={index} value={row.id}>
                                    {row.name}
                                </option>
                            ))
                        }
                    </select>
                </div>

                {/* Tax Settings */}
                <div style={{padding:'20px', display:'flex', flexDirection:'column', gap:'10px'}}>

                    <div>
                        <label>
                            <input 
                                type="checkbox" 
                                onChange={(e)=>setTaxExempt(e.target.checked)} 
                            />
                            Tax Exempt
                        </label>
                    </div>

                    <div>
                        <label>Withholding Tax Rate (%)</label>
                        <input 
                            type="number" 
                            min={0} 
                            max={100} 
                            onChange={(e)=>setWithholdingTax(Number(e.target.value))} 
                        />
                    </div>

                </div>

            </form>
        </div>
    )
}