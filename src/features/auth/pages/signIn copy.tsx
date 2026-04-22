import { FaSignInAlt } from "react-icons/fa";
import { IoMail } from "react-icons/io5";
import { RiLockPasswordFill } from "react-icons/ri";
import TopNavBar from "../../home/components/topNavBar";

export default function SignInPage() {
  return (
    <div
      style={{
        minWidth: "100vw",
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        flexDirection: "column",
        gap: "15px",
      }}
      className="pbColor"
    >
      {/* Navbar */}
      <div
        style={{
          position: "fixed",
          top: 0,
        }}
      >
        <TopNavBar />
      </div>

      <div
        className="sColor"
        style={{
          fontSize: "20px",
          fontWeight: 1000,
        }}
      >
        sign In
      </div>

      <div>
        {/* Form */}
        <form
          style={{
            padding: "20px",
            display: "flex",
            gap: "20px",
            flexDirection: "column",
            borderRadius: "10px",
          }}
        >
          {/* Email */}
          <div
            style={{
              padding: "0px",
              minWidth: "250px",
              maxWidth: "500px",
              width: "70vw",
              display: "flex",
              alignItems: "center",
              borderRadius: "40px",
              height: "50px",
            }}
            className="sbColor pColor"
          >
            <span
              style={{
                fontSize: "20px",
                width: "40px",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                height: "100%",
              }}
            >
              <IoMail style={{ position: "relative", top: "2px" }} />
            </span>

            <input
              name="email"
              type="email"
              placeholder="email@example.com"
              style={{
                display: "inline-block",
                width: "calc(100% - 35px)",
                height: "90%",
                borderRadius: "0px 40px 40px 0px",
                padding: "0px 10px",
                cursor: "pointer",
                fontSize: "15px",
                border: "none",
                borderLeft: "0.5px solid black",
              }}
              className="sbColor"
            />
          </div>

          {/* Password */}
          <div
            style={{
              padding: "0px",
              minWidth: "250px",
              maxWidth: "500px",
              width: "70vw",
              display: "flex",
              alignItems: "center",
              borderRadius: "40px",
              height: "50px",
            }}
            className="sbColor pColor"
          >
            <span
              style={{
                fontSize: "20px",
                width: "40px",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                height: "100%",
              }}
            >
              <RiLockPasswordFill style={{ position: "relative", top: "2px" }} />
            </span>

            <input
              name="password"
              type="password"
              placeholder="********"
              style={{
                display: "inline-block",
                width: "calc(100% - 35px)",
                height: "90%",
                borderRadius: "0px 40px 40px 0px",
                padding: "0px 10px",
                cursor: "pointer",
                fontSize: "15px",
                border: "none",
                borderLeft: "0.5px solid black",
              }}
              className="sbColor"
            />
          </div>

          {/* Button */}
          <div>
            <button
              type="button"
              name="submit"
              value="Submit"
              style={{
                padding: "10px 13px",
                borderRadius: "5px",
                border: "none",
                fontWeight: 700,
                cursor: "pointer",
                display: "flex",
                gap: "8px",
              }}
              className="pColor"
            >
              <FaSignInAlt style={{ fontSize: "20px" }} />
              <span>Submit</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}