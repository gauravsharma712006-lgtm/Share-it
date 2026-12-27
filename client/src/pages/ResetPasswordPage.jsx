export default  function ResetPassword({onSubmit , message}) {

 return (

    <>
  <form onSubmit={onSubmit}>

      <label>
    New Password
    <input name="newPassword" type="password" required />
  </label>

              
              
     <button type="submit">Reset Password</button>





</form>   

<p role="status">{message}</p>

</>


    )

}