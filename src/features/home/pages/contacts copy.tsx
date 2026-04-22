import TopNavBar from "../components/topNavBar";

export default function Contacts() {

  return (
    <section style={{
        display:'flex',
        flexDirection:'column',
        gap:'20px'
    }}>
        {/* top nav bar */}
        <TopNavBar/>

        {/* contacts details */}
        <div>Contact Us</div>
    </section>
  );
}