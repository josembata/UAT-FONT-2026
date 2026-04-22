import { VscLoading } from "react-icons/vsc";

export default function LoadingSpinner(){

    return(
        <span style={{fontSize:'23px', padding:'15px', cursor:'not-allowed'}}>
            <VscLoading className="loadingSpinner"/>
        </span>
    )
}