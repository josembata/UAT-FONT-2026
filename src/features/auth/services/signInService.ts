import { api } from "../../../config/api";

interface formInputType {
  formData: {
    username : string;
    password : string 
  }
}

export default async function SignInService(formInput: formInputType) {
  const { data } = await api.post("/auth/login", formInput.formData);
  return data;
}