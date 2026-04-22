import { useState } from "react";
import { useLocation } from "react-router-dom";

type Identification = {
    idType: string;
    idNumber: string;
    issueDate: string;
    expiryDate: string;
    issueCountry: string;
    isPrimary: boolean;
};

interface Props{
    step_progress_status: string
}

export default function KYCForm({step_progress_status}: Props) {

    const location = useLocation();
    const lastPartOfURL = location.pathname.split("/").pop();

    // Identification states *******************
    const [identifications, setIdentifications] = useState<Identification[]>([
        {
            idType: '',
            idNumber: '',
            issueDate: '',
            expiryDate: '',
            issueCountry: '',
            isPrimary: false
        }
    ]);
    //End *******************************

    if ((step_progress_status === "completed") && (lastPartOfURL === 'kyc')) {
        return <div>This step is already completed.</div>;
    }

    if ((step_progress_status === "pending") && (lastPartOfURL === 'kyc') ) {
        return <div>Please complete all the previous steps before attempting this one.</div>;
    }

    if (lastPartOfURL !== 'kyc') {
        return;
    }

    // Dummy API data
    const identification_types = [
        { id: 1, type: 'National ID' },
        { id: 2, type: 'Passport' },
        { id: 3, type: 'Driver License' }
    ];

    const countries = [
        { id: 1, name: 'Tanzania' },
        { id: 2, name: 'Kenya' }
    ];

    // Add new identification
    const addIdentification = () => {
        setIdentifications([
            ...identifications,
            {
                idType: '',
                idNumber: '',
                issueDate: '',
                expiryDate: '',
                issueCountry: '',
                isPrimary: false
            }
        ]);
    };

    // Remove identification
    const removeIdentification = (index: number) => {
        const updated = identifications.filter((_, i) => i !== index);
        setIdentifications(updated);
    };

    // Set only one primary
    const setPrimary = (index: number) => {
        const updated = identifications.map((id, i) => ({
            ...id,
            isPrimary: i === index
        }));
        setIdentifications(updated);
    };

    return (
        <div>
            <form style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

                {identifications.map((id, index) => (
                    <div key={index} style={{ border: '1px solid gray', padding: '20px', borderRadius: '10px', display: 'flex', flexDirection: 'column', gap: '10px' }}>

                        <div>
                            <label>ID Type</label>
                            <select value={id.idType} onChange={(e) => {
                                const updated = [...identifications];
                                updated[index].idType = e.target.value;
                                setIdentifications(updated);
                            }}>
                                <option value="">Select ID Type</option>
                                {identification_types.map((row, i) => (
                                    <option key={i} value={row.type}>{row.type}</option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label>ID Number</label>
                            <input type="text" value={id.idNumber} onChange={(e) => {
                                const updated = [...identifications];
                                updated[index].idNumber = e.target.value;
                                setIdentifications(updated);
                            }} />
                        </div>

                        <div>
                            <label>Issue Date</label>
                            <input type="date" value={id.issueDate} onChange={(e) => {
                                const updated = [...identifications];
                                updated[index].issueDate = e.target.value;
                                setIdentifications(updated);
                            }} />
                        </div>

                        <div>
                            <label>Expiry Date</label>
                            <input type="date" value={id.expiryDate} onChange={(e) => {
                                const updated = [...identifications];
                                updated[index].expiryDate = e.target.value;
                                setIdentifications(updated);
                            }} />
                        </div>

                        <div>
                            <label>Issue Country</label>
                            <select value={id.issueCountry} onChange={(e) => {
                                const updated = [...identifications];
                                updated[index].issueCountry = e.target.value;
                                setIdentifications(updated);
                            }}>
                                <option value="">Select Country</option>
                                {countries.map((row, i) => (
                                    <option key={i} value={row.name}>{row.name}</option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label>
                                <input
                                    type="checkbox"
                                    checked={id.isPrimary}
                                    onChange={() => setPrimary(index)}
                                />
                                Primary Identification
                            </label>
                        </div>

                        {identifications.length > 1 &&
                            <button type="button" onClick={() => removeIdentification(index)}>Remove</button>
                        }

                    </div>
                ))}

                <button type="button" onClick={addIdentification}>
                    + Add Identification
                </button>

                <button type="button">Submit</button>

            </form>
        </div>
    );
}