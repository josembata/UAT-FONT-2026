import type { ReactNode } from "react"

interface Props{
    children: ReactNode,
}
export default function SideNavContainer({children} : Props){

    return(
        <div className="pbColor" style={{minHeight:'100vh', width:'230px', padding:'20px 0px', display:'flex', flexDirection:'column'}}>
            {children}
        </div>
    )
}