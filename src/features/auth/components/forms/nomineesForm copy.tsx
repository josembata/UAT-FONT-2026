import { useState } from "react";
import { useLocation } from "react-router-dom";

export default function NomineesForm(){

    const location = useLocation();
    const lastPartOfURL = location.pathname.split("/").pop();

    // Nominee states *******************
    const [, setFullName] = useState<string>('');
    const [, setRelationship] = useState<string>('');
    const [, setPhoneNumber] = useState<string>('');
    const [, setEmail] = useState<string>('');
    const [, setAllocationPercent] = useState<number>(0);
    //End *******************************

    if (lastPartOfURL != 'nominees'){
        return
    } 

    return(
        <div>
            <form style={{display:'flex', flexDirection:'column', gap:'20px'}}>

                {/* Nominee Info */}
                <div style={{padding:'20px', display:'flex', flexDirection:'column', gap:'10px'}}>

                    <div>
                        <label>Full Name</label>
                        <input type="text" onChange={(e)=>setFullName(e.target.value)} />
                    </div>

                    <div>
                        <label>Relationship</label>
                        <input type="text" onChange={(e)=>setRelationship(e.target.value)} />
                    </div>

                    <div>
                        <label>Phone Number</label>
                        <input type="text" onChange={(e)=>setPhoneNumber(e.target.value)} />
                    </div>

                    <div>
                        <label>Email</label>
                        <input type="email" onChange={(e)=>setEmail(e.target.value)} />
                    </div>

                    <div>
                        <label>Allocation (%)</label>
                        <input 
                            type="number" 
                            min={0} 
                            max={100} 
                            onChange={(e)=>setAllocationPercent(Number(e.target.value))} 
                        />
                    </div>

                </div>

            </form>
        </div>
    )
}