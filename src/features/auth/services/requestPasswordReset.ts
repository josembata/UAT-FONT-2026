import { api } from "../../../config/api";

interface formInputType {
  email : string | null | undefined;
}

export default async function requsetPasswordReset( formInput: formInputType) {
  const { data } = await api.post("/auth/forgot-password/request", formInput);
  return data;
}