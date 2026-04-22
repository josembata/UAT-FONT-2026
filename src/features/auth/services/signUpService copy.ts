interface formInputType{
    formData : FormData
}

export default async function SignUpService(formInput : formInputType){

    const signUpApiFetchRequest = fetch("URL",{
        body: formInput.formData,
        method:'post',
        credentials: 'include'
    });

    return signUpApiFetchRequest;
}