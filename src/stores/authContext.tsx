import { createContext, useMemo, useState, type ReactNode } from "react"
import UseSignInHook from "../features/auth/hooks/useSignInHook";
import UseSignUpHook from "../features/auth/hooks/useSignUpHook";
import UseSignOutHook from "../features/auth/hooks/useSignOutHook";

interface userType {
    fullName: string | null,
    username: string | null,
    roleCode: string | null,
    roleName: string | null,
    id: string | null,
    token: string | null,
    email: string | null,
    phoneNumber?: string | null,
    isActive?: boolean | null,
    isLocked?: boolean | null
}

interface signType{
    token: string | null,
    user: userType | null | undefined,
}

interface authContextProviderType {
    testingContextValue :string,
    token : string | null,
    isAuth : boolean,
    user : null | userType,
    setUser: (user: userType | null) => void;
    loading: boolean,
    signIn : (formInput : formInputType)=> Promise<signType> | undefined,
    signUp : (formInput : formInputType)=> Promise<signType> | undefined,
    signOut : ()=> Promise<signType> | undefined,
}

interface formInputType{
    formData: FormData
}

interface signInHookInputType {
    formData: {
        username: string;
        password: string;
    }
}

interface signUpHookInputType {
    formData: {
        username: string;
        fullName: string;
        password: string;
        confirmPassword: string;
        email: string;
    }
}

interface dataType {
    user : userType | null,
    token :string | null,
    status : string,
    statusCode : number,
    message : string,    
}

interface PropsType{
    children : ReactNode
}

export const AuthContextProvider = createContext< authContextProviderType | undefined>(undefined);

export default function AuthContext({children} : PropsType){

    const storedUser = useMemo(() => {
        try {
            const raw = localStorage.getItem("alpha_user");
            return raw ? (JSON.parse(raw) as userType) : null;
        } catch {
            return null;
        }
    }, []);

    const storedToken = useMemo(() => {
        return localStorage.getItem("alpha_token");
    }, []);

    const [loading, setLoading] = useState(false);
    const [token, setToken] = useState<string | null>(storedToken);
    const [user, setUserState] = useState<userType | null>(storedUser);

    const setUser = (nextUser: userType | null) => {
        setUserState(nextUser);
        try {
            if (nextUser) {
                localStorage.setItem("alpha_user", JSON.stringify(nextUser));
            } else {
                localStorage.removeItem("alpha_user");
            }
        } catch {
            // Ignore storage write issues.
        }
    };

    const setTokenState = (nextToken: string | null) => {
        setToken(nextToken);
        try {
            if (nextToken) {
                localStorage.setItem("alpha_token", nextToken);
            } else {
                localStorage.removeItem("alpha_token");
            }
        } catch {
            // Ignore storage write issues.
        }
    };

    //signIn
    async function signIn(formInput: formInputType){
        
        const signInHook = UseSignInHook();
        const hookInput: signInHookInputType = {
            formData: {
                username: String(formInput.formData.get("username") ?? ""),
                password: String(formInput.formData.get("password") ?? ""),
            }
        };

        try{
            const data : dataType = await signInHook(hookInput);
            setLoading(true);
            setTokenState(data.token);
            setUser(data.user);
            return data;
        }
        catch(e){
            throw e;
        }
        finally{
            setLoading(false);
        }
    }

    //signUp
    async function signUp(formInput: formInputType){

        const signUpHook = UseSignUpHook();
        const hookInput: signUpHookInputType = {
            formData: {
                username: String(formInput.formData.get("username") ?? ""),
                fullName: String(formInput.formData.get("fullName") ?? ""),
                password: String(formInput.formData.get("password") ?? ""),
                confirmPassword: String(formInput.formData.get("confirmPassword") ?? ""),
                email: String(formInput.formData.get("email") ?? ""),
            }
        };

        try{
            const data : dataType = await signUpHook(hookInput);
            setLoading(true);
            setTokenState(data.token);
            setUser(data.user);
            return data;
        }
        catch(e){
            throw e;
        }
        finally{
            setLoading(false);
        }

    }

    //signOut
    async function signOut(){

        const signOutHook = UseSignOutHook();

        try{
            const data : dataType = await signOutHook();
            setLoading(true);
            setTokenState(data.token);
            setUser(data.user);
            return data;
        }
        catch(e){
            throw e;
        }
        finally{
            setLoading(false);
        }

    }

    return (
        <AuthContextProvider.Provider value={{
            testingContextValue : "we are testing contest value",
            token,
            isAuth : !!token, 
            loading, 
            user,
            setUser, 
            signIn, 
            signOut, 
            signUp
        }}>
            {children}
        </AuthContextProvider.Provider>
    )
}