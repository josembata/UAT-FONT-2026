// import { useState } from "react";
// import SideNavContainer from "../components/sideNavContainer";
// import SideNavContents from "../components/sideNavContents";
// // import SideNavSubContents from "../components/sideNavSubContents";
// // import SideNavSubContainer from "../components/sideNavSubContainer";

// interface subContentType{
//   menu: string;   
//   items: any[];  
// }

// export default function MainApp(){

//     const [currentMenu, setCurrentMenu] = useState('master_setup');
//     // const [currentSubMenu, setCurrentSubMenu] = useState<string | null>(null);
//     const [subContents, setSubContents] = useState<subContentType | null>(null);
//     //const [toggleSubContainer, setToggleSubContainer] = useState();

//     return(
//         <div style={{display:'flex'}}>
//             <SideNavContainer>
//                 <SideNavContents params={{currentMenu, setCurrentMenu, subContents, setSubContents}} />
//             </SideNavContainer> 
//             {/* <SideNavSubContainer params={{subContents}}>
//                 <SideNavSubContents 
//                     params={{
//                         subContents, 
//                         setSubContents,
//                         currentSubMenu,
//                         setCurrentSubMenu
//                     }} 
//                 />
//             </SideNavSubContainer> */}
//         </div>               
//     )
// }