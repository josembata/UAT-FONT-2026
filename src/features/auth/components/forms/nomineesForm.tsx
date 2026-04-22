import { useState } from "react";
import { useLocation } from "react-router-dom";

type Nominee = {
    fullName: string;
    relationship: string;
    phoneNumber: string;
    email: string;
    allocationPercent: number;
};

interface Props{
    step_progress_status: string
}

export default function NomineesForm({step_progress_status}:Props) {

    const location = useLocation();
    const lastPartOfURL = location.pathname.split("/").pop();

    // Nominees state *******************
    const [nominees, setNominees] = useState<Nominee[]>([
        { fullName: '', relationship: '', phoneNumber: '', email: '', allocationPercent: 0 }
    ]);
    // End *******************************

    if ((step_progress_status === "completed") && (lastPartOfURL === 'nominees')) {
        return <div>This step is already completed.</div>;
    }

    if ((step_progress_status === "pending") && (lastPartOfURL === 'nominees') ) {
        return <div>Please complete all the previous steps before attempting this one.</div>;
    }

    if (lastPartOfURL !== 'nominees') return;

    // Add new nominee
    const addNominee = () => {
        setNominees([...nominees, { fullName: '', relationship: '', phoneNumber: '', email: '', allocationPercent: 0 }]);
    };

    // Remove nominee
    const removeNominee = (index: number) => {
        const updated = nominees.filter((_, i) => i !== index);
        setNominees(updated);
    };

    return (
        <div>
            <form style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {nominees.map((nominee, index) => (
                    <div key={index} style={{ border: '1px solid gray', padding: '20px', borderRadius: '10px', display: 'flex', flexDirection: 'column', gap: '10px' }}>

                        <div>
                            <label>Full Name</label>
                            <input type="text" value={nominee.fullName} onChange={(e) => {
                                const updated = [...nominees];
                                updated[index].fullName = e.target.value;
                                setNominees(updated);
                            }} />
                        </div>

                        <div>
                            <label>Relationship</label>
                            <input type="text" value={nominee.relationship} onChange={(e) => {
                                const updated = [...nominees];
                                updated[index].relationship = e.target.value;
                                setNominees(updated);
                            }} />
                        </div>

                        <div>
                            <label>Phone Number</label>
                            <input type="text" value={nominee.phoneNumber} onChange={(e) => {
                                const updated = [...nominees];
                                updated[index].phoneNumber = e.target.value;
                                setNominees(updated);
                            }} />
                        </div>

                        <div>
                            <label>Email</label>
                            <input type="email" value={nominee.email} onChange={(e) => {
                                const updated = [...nominees];
                                updated[index].email = e.target.value;
                                setNominees(updated);
                            }} />
                        </div>

                        <div>
                            <label>Allocation (%)</label>
                            <input type="number" min={0} max={100} value={nominee.allocationPercent} onChange={(e) => {
                                const updated = [...nominees];
                                updated[index].allocationPercent = Number(e.target.value);
                                setNominees(updated);
                            }} />
                        </div>

                        {nominees.length > 1 &&
                            <button type="button" onClick={() => removeNominee(index)}>Remove</button>
                        }

                    </div>
                ))}

                <button type="button" onClick={addNominee}>+ Add Nominee</button>
                <button type="submit">Submit</button>
            </form>
        </div>
    );
}