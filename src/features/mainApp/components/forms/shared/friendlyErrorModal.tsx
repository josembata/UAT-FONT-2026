import { useState } from "react";
import Overlay from "./overlay";

interface FriendlyErrorModalProps {
  open: boolean;
  title: string;
  message: string;
  details?: string;
  onClose: () => void;
}

export default function FriendlyErrorModal({ open, title, message, details, onClose }: FriendlyErrorModalProps) {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const handleClose = () => {
    setCopied(false);
    onClose();
  };

  const handleCopyDetails = async () => {
    if (!details) {
      return;
    }

    try {
      await navigator.clipboard.writeText(details);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section style={modalWrapperStyle}>
      <div className="friendly-error-modal" style={modalStyle}>
        <div className="friendly-error-modal__eyebrow">Attention needed</div>
        <h3 style={titleStyle}>{title}</h3>
        <p style={messageStyle}>{message}</p>
        {details && <p className="friendly-error-modal__details" style={detailsStyle}>{details}</p>}
        <div style={actionsStyle}>
          {details && <button type="button" className="submit" onClick={handleCopyDetails}>{copied ? "Copied" : "Copy Details"}</button>}
          <button type="button" className="submit pbColor lColor1" onClick={handleClose}>Close</button>
        </div>
      </div>
      <div onClick={handleClose}><Overlay /></div>
    </section>
  );
}

const modalWrapperStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  position: "fixed",
  top: 0,
  left: 0,
  width: "100vw",
  height: "100vh",
  zIndex: 4,
};

const modalStyle: React.CSSProperties = {
  width: "min(520px, 92vw)",
  maxHeight: "80vh",
  overflowY: "auto",
  backgroundColor: "#fff",
  borderRadius: "16px",
  boxShadow: "0 20px 50px rgba(0, 0, 0, 0.25)",
  padding: "24px",
  position: "relative",
  zIndex: 5,
};

const titleStyle: React.CSSProperties = {
  margin: "0 0 12px 0",
  color: "#b91c1c",
  fontSize: "22px",
};

const messageStyle: React.CSSProperties = {
  margin: "0 0 12px 0",
  color: "#1f2937",
  lineHeight: 1.5,
};

const detailsStyle: React.CSSProperties = {
  margin: "0 0 16px 0",
  color: "#6b7280",
  fontSize: "12px",
  lineHeight: 1.5,
  whiteSpace: "pre-wrap",
  wordBreak: "break-word",
};

const actionsStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "flex-end",
  gap: "10px",
};
