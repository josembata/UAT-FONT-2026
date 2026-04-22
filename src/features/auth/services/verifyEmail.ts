import { api } from "../../../config/api";

interface formInputType {
  formData: {
    email : string | null | undefined;
    code : string
     
  }
}

export default async function VeryEmailService(formInput: formInputType) {
  const { data } = await api.post("/auth/register/verify-code", formInput.formData);
  return data;
}