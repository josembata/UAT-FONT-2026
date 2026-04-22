import { useState } from "react";
import { useLocation } from "react-router-dom";

export default function ContactsForm(){

    const location = useLocation();
    const lastPartOfURL = location.pathname.split("/").pop();

    // Contact states *******************
    const [, setContactName] = useState<string>('');
    const [, setDesignation] = useState<string>('');
    const [, setPhoneNumber] = useState<string>('');
    const [, setEmail] = useState<string>('');
    const [, setIsPrimary] = useState<boolean>(false);
    //End *******************************

    if (lastPartOfURL != 'contacts'){
        return
    } 

    return(
        <div>
            <form style={{display:'flex', flexDirection:'column', gap:'20px'}}>

                {/* Contact Info */}
                <div style={{padding:'20px', display:'flex', flexDirection:'column', gap:'10px'}}>

                    <div>
                        <label>Contact Name</label>
                        <input type="text" onChange={(e)=>setContactName(e.target.value)} />
                    </div>

                    <div>
                        <label>Designation</label>
                        <input type="text" onChange={(e)=>setDesignation(e.target.value)} />
                    </div>

                    <div>
                        <label>Phone Number</label>
                        <input type="text" onChange={(e)=>setPhoneNumber(e.target.value)} />
                    </div>

                    <div>
                        <label>Email</label>
                        <input type="email" onChange={(e)=>setEmail(e.target.value)} />
                    </div>

                </div>

                {/* Primary Flag */}
                <div style={{padding:'20px'}}>
                    <label>
                        <input type="checkbox" onChange={(e)=>setIsPrimary(e.target.checked)} />
                        Primary Contact
                    </label>
                </div>

            </form>
        </div>
    )
}