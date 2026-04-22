import { useContext } from "react";
import { AuthContextProvider } from "../../../stores/authContext";
import TopNavBar from "../components/topNavBar";

export default function AboutPage() {
  const authContextValues = useContext(AuthContextProvider);

  return (
    <section>
        {/* top nav bar */}
        <TopNavBar/>

        {/* about us sample */}
        <div style={{ padding: "40px", fontFamily: "Arial, sans-serif" }}>
            <h1>About Alpha Fund</h1>
            <p>
                Alpha Fund Management System is a secure and efficient platform
                designed to manage investor subscriptions, redemptions, and holdings.
            </p>
            <p>
                Our goal is to provide seamless operations for fund managers and investors,
                ensuring transparency and accuracy in all processes.
            </p>
            <p>Context value test: {authContextValues?.testingContextValue}</p>
        </div>
    </section>
  );
}