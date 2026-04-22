
interface subContentsType{
    params : {
        subContents : any[] | null;
        setSubContents : (arg:any[])=>void
        currentSubMenu : string | null;
        setCurrentSubMenu : (arg: string)=>void
    }
}
export default function SideNavSubContents({params}:subContentsType){

    return(
        <div style={{display:'flex', flexDirection:'column', gap:'15px'}} className="sbColor">
            {params.subContents?.map((content, index)=>(
                <div key={index}>
                    {content}
                </div>
            ))}
        </div>
    )
}