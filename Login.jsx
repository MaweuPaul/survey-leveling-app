<button
  type="button"
  onClick={togglePassword}
  className="absolute right-3 top-1/2 transform -transalate-y-1/2"
>
  {showPassword ? <EyeOffIcon size={20} /> : <EyeClosedIcon size={20} />}
</button>;
