import SignOutService from "../services/signOutService";

export default function UseSignInHook(){

    async function signInHookRequest(){
        try{
            return await SignOutService();
        }
        catch(e){
            throw e;
        }
    }

    return signInHookRequest;
}