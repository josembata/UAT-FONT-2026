import { useState } from "react";
import { useLocation } from "react-router-dom";

type Contact = {
    contactName: string;
    designation: string;
    phoneNumber: string;
    email: string;
    isPrimary: boolean;
};

interface Props{
    step_progress_status: string
}

export default function ContactsForm({step_progress_status}:Props) {

    const location = useLocation();
    const lastPartOfURL = location.pathname.split("/").pop();

    // Contact states *******************
    const [contacts, setContacts] = useState<Contact[]>([
        {
            contactName: '',
            designation: '',
            phoneNumber: '',
            email: '',
            isPrimary: false
        }
    ]);
    // End *******************************


    if ((step_progress_status === "completed") && (lastPartOfURL === 'contacts')) {
        return <div>This step is already completed.</div>;
    }

    if ((step_progress_status === "pending") && (lastPartOfURL === 'contacts') ) {
        return <div>Please complete all the previous steps before attempting this one.</div>;
    }

    if (lastPartOfURL !== 'contacts') {
        return;
    }

    // Add new contact
    const addContact = () => {
        setContacts([
            ...contacts,
            {
                contactName: '',
                designation: '',
                phoneNumber: '',
                email: '',
                isPrimary: false
            }
        ]);
    };

    // Remove contact
    const removeContact = (index: number) => {
        const updated = contacts.filter((_, i) => i !== index);
        setContacts(updated);
    };

    // Only one primary contact
    const setPrimary = (index: number) => {
        const updated = contacts.map((c, i) => ({
            ...c,
            isPrimary: i === index
        }));
        setContacts(updated);
    };

    return (
        <div>
            <form style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

                {contacts.map((contact, index) => (
                    <div key={index} style={{ border: '1px solid gray', padding: '20px', borderRadius: '10px', display: 'flex', flexDirection: 'column', gap: '10px' }}>

                        <div>
                            <label>Contact Name</label>
                            <input type="text" value={contact.contactName} onChange={(e) => {
                                const updated = [...contacts];
                                updated[index].contactName = e.target.value;
                                setContacts(updated);
                            }} />
                        </div>

                        <div>
                            <label>Designation</label>
                            <input type="text" value={contact.designation} onChange={(e) => {
                                const updated = [...contacts];
                                updated[index].designation = e.target.value;
                                setContacts(updated);
                            }} />
                        </div>

                        <div>
                            <label>Phone Number</label>
                            <input type="text" value={contact.phoneNumber} onChange={(e) => {
                                const updated = [...contacts];
                                updated[index].phoneNumber = e.target.value;
                                setContacts(updated);
                            }} />
                        </div>

                        <div>
                            <label>Email</label>
                            <input type="email" value={contact.email} onChange={(e) => {
                                const updated = [...contacts];
                                updated[index].email = e.target.value;
                                setContacts(updated);
                            }} />
                        </div>

                        <div>
                            <label>
                                <input type="checkbox" checked={contact.isPrimary} onChange={() => setPrimary(index)} />
                                Primary Contact
                            </label>
                        </div>

                        {contacts.length > 1 &&
                            <button type="button" onClick={() => removeContact(index)}>Remove</button>
                        }

                    </div>
                ))}

                <button type="button" onClick={addContact}>+ Add Contact</button>
                <button type="button">Submit</button>

            </form>
        </div>
    );
}