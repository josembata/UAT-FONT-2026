import { BrowserRouter } from "react-router-dom";
import RoutesIndex from "../routes";
import AuthContext from "../stores/authContext";
import GlobalApiErrorModal from "./globalApiErrorModal";
import GlobalTablePagination from "./globalTablePagination";

export default function AppProvider(){
    
    return (
        <AuthContext>
            <BrowserRouter>
                <RoutesIndex />
                <GlobalApiErrorModal />
                <GlobalTablePagination />
            </BrowserRouter>
        </AuthContext>
)
}