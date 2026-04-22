import { api } from "../../../config/api";

export default async function SignOutService(){
    const { data } = await api.post("/auth/logout");
    return data;
}