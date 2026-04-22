import { useState } from "react";
import { useLocation } from "react-router-dom";

type BankAccount = {
    bankName: string;
    branchName: string;
    accountName: string;
    accountNumber: string;
    swiftCode: string;
    iban: string;
    currency: string;
    isPrimary: boolean;
};

interface Prop{
    step_progress_status : string
}

export default function BankAccountsForm({step_progress_status}: Prop){

    const location = useLocation();
    const lastPartOfURL = location.pathname.split("/").pop();

    // Bank Accounts states *******************
    const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([
        {
            bankName: '',
            branchName: '',
            accountName: '',
            accountNumber: '',
            swiftCode: '',
            iban: '',
            currency: '',
            isPrimary: false
        }
    ]);
    //End *******************************

        if ((step_progress_status === "completed") && (lastPartOfURL === 'bank-accounts')) {
        return <div>This step is already completed.</div>;
    }

    if ((step_progress_status === "pending") && (lastPartOfURL === 'bank-accounts')) {
        return <div>Please complete all the previous steps before attempting this one.</div>;
    }

    if (lastPartOfURL != 'bank-accounts'){
        return
    } 

    // Dummy API data
    const currencies = [
        { id: 1, code: 'TZS' },
        { id: 2, code: 'USD' },
        { id: 3, code: 'KES' }
    ];

    // Update function
    const updateBankAccount = <K extends keyof BankAccount>(
        index: number,
        field: K,
        value: BankAccount[K]
    ) => {
        const updated = [...bankAccounts];

        // 🔥 Only ONE primary account logic
        if (field === 'isPrimary' && value === true) {
            updated.forEach((acc, i) => {
                acc.isPrimary = i === index;
            });
        } else {
            updated[index][field] = value;
        }

        setBankAccounts(updated);
    };

    // Add new bank account
    const addBankAccount = () => {
        setBankAccounts([
            ...bankAccounts,
            {
                bankName: '',
                branchName: '',
                accountName: '',
                accountNumber: '',
                swiftCode: '',
                iban: '',
                currency: '',
                isPrimary: false
            }
        ]);
    };

    // Remove bank account
    const removeBankAccount = (index: number) => {
        const updated = bankAccounts.filter((_, i) => i !== index);
        setBankAccounts(updated);
    };

    return(
        <div>
            <form style={{display:'flex', flexDirection:'column', gap:'20px'}}>

                {
                    bankAccounts.map((account, index)=>(
                        <div key={index} style={{border:'1px solid gray', padding:'20px', borderRadius:'10px', display:'flex', flexDirection:'column', gap:'10px'}}>

                            <div>
                                <label>Bank Name</label>
                                <input 
                                    type="text" 
                                    value={account.bankName}
                                    onChange={(e)=>updateBankAccount(index, 'bankName', e.target.value)} 
                                />
                            </div>

                            <div>
                                <label>Branch Name</label>
                                <input 
                                    type="text" 
                                    value={account.branchName}
                                    onChange={(e)=>updateBankAccount(index, 'branchName', e.target.value)} 
                                />
                            </div>

                            <div>
                                <label>Account Name</label>
                                <input 
                                    type="text" 
                                    value={account.accountName}
                                    onChange={(e)=>updateBankAccount(index, 'accountName', e.target.value)} 
                                />
                            </div>

                            <div>
                                <label>Account Number</label>
                                <input 
                                    type="text" 
                                    value={account.accountNumber}
                                    onChange={(e)=>updateBankAccount(index, 'accountNumber', e.target.value)} 
                                />
                            </div>

                            <div>
                                <label>SWIFT Code</label>
                                <input 
                                    type="text" 
                                    value={account.swiftCode}
                                    onChange={(e)=>updateBankAccount(index, 'swiftCode', e.target.value)} 
                                />
                            </div>

                            <div>
                                <label>IBAN</label>
                                <input 
                                    type="text" 
                                    value={account.iban}
                                    onChange={(e)=>updateBankAccount(index, 'iban', e.target.value)} 
                                />
                            </div>

                            <div>
                                <label>Currency</label>
                                <select 
                                    value={account.currency}
                                    onChange={(e)=>updateBankAccount(index, 'currency', e.target.value)}
                                >
                                    <option value="">Select Currency</option>
                                    {
                                        currencies.map((row, i)=>(
                                            <option key={i} value={row.code}>
                                                {row.code}
                                            </option>
                                        ))
                                    }
                                </select>
                            </div>

                            <div>
                                <label>
                                    <input 
                                        type="checkbox" 
                                        checked={account.isPrimary}
                                        onChange={(e)=>updateBankAccount(index, 'isPrimary', e.target.checked)} 
                                    />
                                    Primary Account
                                </label>
                            </div>

                            {/* Remove button */}
                            {
                                bankAccounts.length > 1 &&
                                <button type="button" onClick={()=>removeBankAccount(index)}>
                                    Remove
                                </button>
                            }

                        </div>
                    ))
                }

                {/* Add button */}
                <button type="button" onClick={addBankAccount}>
                    + Add Bank Account
                </button>

                {/* Submit button */}
                <button type="button" >
                    Submit
                </button>

            </form>
        </div>
    )
}