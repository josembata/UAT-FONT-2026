import SignUpService from "../services/signUpService";

interface formInputType{
    formData : {
        username : string,
        fullName : string,
        password : string,
        confirmPassword : string,
        email: string
    }
}

export default function UseSignUpHook(){

    async function signUpHookRequest(formInput : formInputType){
        try{
            return await SignUpService(formInput);
        }
        catch(e){
            throw e;
        }
    }

    return signUpHookRequest;
}