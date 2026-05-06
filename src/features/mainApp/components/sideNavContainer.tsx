import type { ReactNode } from "react"

interface Props{
    windowWidth : number
    navMenu: boolean
    children: ReactNode,
    appTheme: "executive" | "public",
}
export default function SideNavContainer({children, navMenu, windowWidth, appTheme} : Props){
    const isDesktop = windowWidth > 720;

    return(
        <aside 
            className={`
                app-sidenav app-sidenav--${appTheme} h-screen flex-col transition-all duration-300 ease-out
                ${isDesktop ? (navMenu ? 'flex w-72 p-5 z-10' : 'w-0 overflow-hidden p-0 z-10') : (navMenu ? 'fixed left-0 top-0 z-50 flex w-[min(86vw,320px)] max-w-[320px] p-5' : 'fixed left-0 top-0 z-50 w-0 overflow-hidden p-0')}
            `}
            style={{
                overflow: navMenu ? 'auto' : 'hidden'
            }}
        >
            {children}
        </aside>
    )
}
