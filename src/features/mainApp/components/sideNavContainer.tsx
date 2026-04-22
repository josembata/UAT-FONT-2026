import type { ReactNode } from "react"

interface Props{
    windowWidth : number
    navMenu: boolean
    children: ReactNode,
}
export default function SideNavContainer({children, navMenu, windowWidth} : Props){

    console.log(windowWidth)

    return(
        <div className="pbColor" style={{
            height:'100vh', 
            width: navMenu ? '230px' : '0px', 
            // minWidth: windowWidth > 720 ? "230px" : "80%",
            overflow: navMenu ? 'auto' : 'hidden',
            padding: navMenu ? '20px 10px' : '0px', 
            display:'flex', 
            zIndex: windowWidth > 720 ? 1 : 2, 
            flexDirection:'column', 
            transition:'all ease-out',
            boxShadow:'1px 2px 20px black',
        }}
        >
            {children}
        </div>
    )
}