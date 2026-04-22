export default function Overlay(){
    return(
        <div style={formOverlay}></div>
    )
}


const formOverlay: React.CSSProperties = {
  width:'100vw',
  height:'100vh',
  backdropFilter:'blur(5px)',
  backgroundColor:'rgba(150,150,150,0.2)',
  boxShadow:"2px 3px 30px white",
  position:'fixed',
  top:'0px',
  left:'0px', 
  cursor:'pointer' 
}