import { VscLoading } from "react-icons/vsc";

export default function LoadingSpinner(){

    return(
        <span style={{fontSize:'18px', display:'inline-flex', alignItems:'center', justifyContent:'center', cursor:'not-allowed'}}>
            <VscLoading className="loadingSpinner"/>
        </span>
    )
}
