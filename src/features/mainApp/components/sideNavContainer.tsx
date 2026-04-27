import type { ReactNode } from "react"

interface Props{
    windowWidth : number
    navMenu: boolean
    children: ReactNode,
}
export default function SideNavContainer({children, navMenu, windowWidth} : Props){
    return(
        <aside 
            className={`
                h-screen flex-col border-r border-white/20 bg-white/90 backdrop-blur-xl transition-all duration-300 ease-out
                ${navMenu ? 'flex w-72 p-5' : 'w-0 overflow-hidden p-0'}
                ${windowWidth > 720 ? 'z-10 shadow-xl shadow-purple-500/10' : 'z-20 shadow-2xl shadow-purple-500/30'}
            `}
            style={{
                overflow: navMenu ? 'auto' : 'hidden'
            }}
        >
            {children}
        </aside>
    )
}