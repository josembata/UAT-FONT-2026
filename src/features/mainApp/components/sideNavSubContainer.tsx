import type { ReactNode } from "react"

interface Props{
    children: ReactNode,
    params:{
        subContents : any[] | null
    }
}

export default function SideNavSubContainer({children, params} : Props){

    let width;
    params.subContents ? width = '150px' : width = "0px";

    return(
        <div
            className="sbColor sidenavAnime"
            style={{
                minHeight:'100vh',
                width,
                padding: params.subContents ? '20px 10px' : "0px",
                display:'flex',
                flexDirection:'column',
                boxShadow:'1px 0.5px 15px black',
                position:'relative',
                left: params.subContents ? '0px' : '-10px',
                transition: 'width 0.3s ease, left 0.3s ease',
                overflow: 'hidden'
            }}
        >
            {children}
        </div>
    )
}