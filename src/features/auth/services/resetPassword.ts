import { api } from "../../../config/api";

interface formInputType {
  password : string | null | undefined;
  confirmPassword : string | null | undefined;
  token : string | null | undefined;
}

export default async function ResetPassword( formInput: formInputType) {
  const { data } = await api.post("/auth/forgot-password/reset", formInput);
  return data;
}