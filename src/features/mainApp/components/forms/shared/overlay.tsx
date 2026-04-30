export default function Overlay(){
    return(
        <div className="app-modal-overlay" style={formOverlay}></div>
    )
}


const formOverlay: React.CSSProperties = {
  width:'100vw',
  height:'100vh',
  backdropFilter:'blur(18px)',
  WebkitBackdropFilter:'blur(18px)',
  background:'radial-gradient(circle at top, rgba(201,169,97,0.18), transparent 32%), rgba(4, 14, 27, 0.62)',
  position:'fixed',
  top:'0px',
  left:'0px', 
  cursor:'pointer',
  zIndex: 0,
} 
