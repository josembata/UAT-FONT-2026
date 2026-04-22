import { api } from "../../../config/api";

interface formInputType {
  formData: {
    email : string | null | undefined;
  }
}

export default async function resendCodeService( formInput: formInputType) {
  const { data } = await api.post("/auth/register/resend-code", formInput.formData);
  return data;
}