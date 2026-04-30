import type { ReactNode } from "react"

interface Props{
    windowWidth : number
    navMenu: boolean
    children: ReactNode,
    appTheme: "executive" | "public",
}
export default function SideNavContainer({children, navMenu, windowWidth, appTheme} : Props){
    return(
        <aside 
            className={`
                app-sidenav app-sidenav--${appTheme} h-screen flex-col transition-all duration-300 ease-out
                ${navMenu ? 'flex w-72 p-5' : 'w-0 overflow-hidden p-0'}
                ${windowWidth > 720 ? 'z-10' : 'z-20'}
            `}
            style={{
                overflow: navMenu ? 'auto' : 'hidden'
            }}
        >
            {children}
        </aside>
    )
}
