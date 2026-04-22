import { api } from "../../../config/api";

interface formInputType{
    formData : {
        username : string,
        fullName : string,
        password : string,
        confirmPassword : string,
        email: string
    }
}

export default async function SignUpService(formInput : formInputType){

  const { data } = await api.post("/auth/register/send-code", formInput.formData);
  return data;
}
