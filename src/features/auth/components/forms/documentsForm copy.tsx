import { useState } from "react";
import { useLocation } from "react-router-dom";

export default function DocumentsForm(){

    const location = useLocation();
    const lastPartOfURL = location.pathname.split("/").pop();

    // Document states *******************
    const [, setDocumentType] = useState<string>('');
    const [, setDocumentName] = useState<string>('');
    const [, setFile] = useState<File | null>(null);
    const [, setIssueDate] = useState<string>('');
    const [, setExpiryDate] = useState<string>('');
    const [, setRemarks] = useState<string>('');
    //End *******************************

    if (lastPartOfURL != 'documents'){
        return
    } 

    // Dummy API data
    const document_types = [
        { id: 1, name: 'Passport' },
        { id: 2, name: 'National ID' },
        { id: 3, name: 'Bank Statement' }
    ];

    return(
        <div>
            <form style={{display:'flex', flexDirection:'column', gap:'20px'}}>

                {/* Document Type */}
                <div style={{padding:'20px', display:'flex', flexDirection:'column', gap:'10px'}}>
                    <label>Document Type</label>
                    <select onChange={(e)=>setDocumentType(e.target.value)}>
                        <option value="">Select Document</option>
                        {
                            document_types.map((row, index)=>(
                                <option key={index} value={row.id}>
                                    {row.name}
                                </option>
                            ))
                        }
                    </select>
                </div>

                {/* Document Info */}
                <div style={{padding:'20px', display:'flex', flexDirection:'column', gap:'10px'}}>

                    <div>
                        <label>Document Name</label>
                        <input type="text" onChange={(e)=>setDocumentName(e.target.value)} />
                    </div>

                    <div>
                        <label>Upload File</label>
                        <input 
                            type="file" 
                            onChange={(e)=>setFile(e.target.files ? e.target.files[0] : null)} 
                        />
                    </div>

                    <div>
                        <label>Issue Date</label>
                        <input type="date" onChange={(e)=>setIssueDate(e.target.value)} />
                    </div>

                    <div>
                        <label>Expiry Date</label>
                        <input type="date" onChange={(e)=>setExpiryDate(e.target.value)} />
                    </div>

                    <div>
                        <label>Remarks</label>
                        <input type="text" onChange={(e)=>setRemarks(e.target.value)} />
                    </div>

                </div>

            </form>
        </div>
    )
}