import { useState } from "react";
import { useLocation } from "react-router-dom";

type Document = {
    documentType: string;
    documentName: string;
    file: File | null;
    issueDate: string;
    expiryDate: string;
    remarks: string;
};

interface Props{
    step_progress_status: string
}
export default function DocumentsForm({step_progress_status}:Props) {

    const location = useLocation();
    const lastPartOfURL = location.pathname.split("/").pop();

    // Documents state *******************
    const [documents, setDocuments] = useState<Document[]>([
        { documentType: '', documentName: '', file: null, issueDate: '', expiryDate: '', remarks: '' }
    ]);
    // End *******************************

     if ((step_progress_status === "completed") && (lastPartOfURL === 'documents')) {
        return <div>This step is already completed.</div>;
    }

    if ((step_progress_status === "pending") && (lastPartOfURL === 'documents') ) {
        return <div>Please complete all the previous steps before attempting this one.</div>;
    }

    if (lastPartOfURL !== 'documents') return;

    // Dummy API data
    const document_types = [
        { id: 1, name: 'Passport' },
        { id: 2, name: 'National ID' },
        { id: 3, name: 'Bank Statement' }
    ];

    // Add new document
    const addDocument = () => {
        setDocuments([...documents, { documentType: '', documentName: '', file: null, issueDate: '', expiryDate: '', remarks: '' }]);
    };

    // Remove document
    const removeDocument = (index: number) => {
        const updated = documents.filter((_, i) => i !== index);
        setDocuments(updated);
    };

    return (
        <div>
            <form style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

                {documents.map((doc, index) => (
                    <div key={index} style={{ border: '1px solid gray', padding: '20px', borderRadius: '10px', display: 'flex', flexDirection: 'column', gap: '10px' }}>

                        <div>
                            <label>Document Type</label>
                            <select value={doc.documentType} onChange={(e) => {
                                const updated = [...documents];
                                updated[index].documentType = e.target.value;
                                setDocuments(updated);
                            }}>
                                <option value="">Select Document</option>
                                {document_types.map((row, i) => (
                                    <option key={i} value={row.id}>{row.name}</option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label>Document Name</label>
                            <input type="text" value={doc.documentName} onChange={(e) => {
                                const updated = [...documents];
                                updated[index].documentName = e.target.value;
                                setDocuments(updated);
                            }} />
                        </div>

                        <div>
                            <label>Upload File</label>
                            <input type="file" onChange={(e) => {
                                const updated = [...documents];
                                updated[index].file = e.target.files ? e.target.files[0] : null;
                                setDocuments(updated);
                            }} />
                        </div>

                        <div>
                            <label>Issue Date</label>
                            <input type="date" value={doc.issueDate} onChange={(e) => {
                                const updated = [...documents];
                                updated[index].issueDate = e.target.value;
                                setDocuments(updated);
                            }} />
                        </div>

                        <div>
                            <label>Expiry Date</label>
                            <input type="date" value={doc.expiryDate} onChange={(e) => {
                                const updated = [...documents];
                                updated[index].expiryDate = e.target.value;
                                setDocuments(updated);
                            }} />
                        </div>

                        <div>
                            <label>Remarks</label>
                            <input type="text" value={doc.remarks} onChange={(e) => {
                                const updated = [...documents];
                                updated[index].remarks = e.target.value;
                                setDocuments(updated);
                            }} />
                        </div>

                        {documents.length > 1 &&
                            <button type="button" onClick={() => removeDocument(index)}>Remove</button>
                        }

                    </div>
                ))}

                <button type="button" onClick={addDocument}>+ Add Document</button>
                <button type="button">Submit</button>
            </form>
        </div>
    );
}