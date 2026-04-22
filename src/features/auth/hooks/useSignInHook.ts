import SignInService from "../services/signInService";

interface formInputType {
  formData: {
    username: string;
    password: string;
  };
}

export default function UseSignInHook() {

  async function signInHookRequest(formInput: formInputType) {
    try {
      const res = await SignInService(formInput);
      return res; // already the data
    } catch (e) {
        console.log(e)
      throw e;
    }
  }

  return signInHookRequest;
}