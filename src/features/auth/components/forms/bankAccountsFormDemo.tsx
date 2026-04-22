import { useState } from "react"

interface backAccountType{
    demo : string,
    isPrimary : boolean
}
export default function BankAccountsForm(){

    const [bankAccounts, setBankAccounts] = useState<backAccountType[]>([
        {
            demo:'',
            isPrimary : false
        }
    ]);

    const addMore = ()=>{
        setBankAccounts([...bankAccounts,{demo:'',isPrimary: false}]);
    }

    const removeMore = (index : string | number)=>{
        const updated = bankAccounts.filter((_,i)=>i !== index);
        setBankAccounts(updated);
    }

    const setIsPrimary = (i:string | number)=>{
        const accounts = bankAccounts.map((account, index)=> 
        ({
            ...account, 
            isPrimary : i == index ? true : false
        })
        );

        setBankAccounts(accounts);
    }

    return(
        <form>
            {
                bankAccounts.map((account, index)=>(
                <div key={index}
                style={{border:'1px solid red', padding:"20px" ,borderRadius:'20px', margin:'20px'}}>
                    <label>Demo input: </label>
                    <input
                        type="text"
                        value={account.demo}
                        onChange={(e) => {
                            const updated = [...bankAccounts];
                            updated[index].demo = e.target.value;
                            setBankAccounts(updated);
                        }}
                    />
                    {
                        bankAccounts.length > 1 &&
                        <button type="button" onClick={()=>removeMore(index)}>Remove</button>
                    }
                    <label>Primal </label>
                    <input type="checkbox" name='promary' onChange={()=>setIsPrimary(index)} checked={account.isPrimary}/>
                </div>
                ))
            }
            <button type="button" style={{margin:'20px', padding:'12px'}} onClick={()=>{addMore()}}>
                + Add 
            </button>
            <button type="submit" name="submit" style={{margin:'20px', padding:'12px'}}>
                Submit
            </button>
        </form>
    )
}