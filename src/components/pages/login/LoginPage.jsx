import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from '../../../contexts/AuthContext';
import { verifyCredentials } from '../../../utils/auth';

const LoginPage = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [passwordType, setPasswordType] = useState('password');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const passwordInputRef = useRef(null);
  const { login, isAuthenticated } = useAuth();

  useEffect(() => {
    // Redirect if already authenticated
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }

    // Block back navigation
    window.history.pushState(null, '', window.location.href);
    const handlePopState = () => {
      window.history.pushState(null, '', window.location.href);
    };
    window.addEventListener('popstate', handlePopState);
    
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [isAuthenticated, navigate]);

  const handleLogin = async () => {
    if (!username || !password) {
      alert('Please enter both username and password');
      return;
    }

    setIsLoading(true);
    try {
      const result = await verifyCredentials(username, password);
      if (result.success) {
        await login(result.user); // Use login from AuthContext
        navigate('/dashboard', { replace: true });
      } else {
        alert(result.error || 'Invalid username or password');
      }
    } catch (error) {
      console.error('Login error:', error);
      alert('Error connecting to server. Please make sure the server is running.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUsernameChange = (e) => {
    setUsername(e.target.value);
  };

  const handlePasswordChange = (e) => {
    setPassword(e.target.value);
  };

  const togglePasswordVisibility = () => {
    setPasswordType((prevType) => (prevType === 'password' ? 'text' : 'password'));
  };

  const handleUsernameKeyDown = (e) => {
    if (e.key === 'Enter') {
      passwordInputRef.current?.focus();
    }
  };

  return (
    <div className="login-page h-screen w-screen relative overflow-hidden custom-class"
      style={{
        background:
          "radial-gradient(closest-side, rgba(0, 133, 255, 1.00) 0%,rgba(0, 52, 101, 1.00) 100%)",
        boxShadow:
          "22px 35px 91px 0px rgba(0, 0, 0, 0.10),  89px 139px 165px 0px rgba(0, 0, 0, 0.09),  200px 312px 223px 0px rgba(0, 0, 0, 0.05),  355px 556px 264px 0px rgba(0, 0, 0, 0.01),  555px 868px 288px 0px rgba(0, 0, 0, 0.00)",
      }}
    >

      <img
        className="w-[9.18%] h-[5.24%] absolute right-[24.52%] left-[66.3%] bottom-[25.87%] top-[68.89%] overflow-visible"
        style={{ mixBlendMode: "luminosity" }}
        src="/login asset/group6.svg"
        alt="group6"
      />
      <img
        className="w-[11.91%] h-[14.04%] absolute right-[66.42%] left-[21.67%] bottom-[12.49%] top-[73.47%] overflow-visible"
        style={{ mixBlendMode: "luminosity" }}
        src="/login asset/group0.svg"
        alt="group0"
      />
      <img
        className="w-[19.24%] h-[34.2%] absolute right-[57.86%] left-[22.9%] bottom-[6.31%] top-[59.48%] overflow-visible"
        style={{ mixBlendMode: "luminosity" }}
        src="/login asset/group1.svg"
        alt="group1"
      />
      <img
        className="w-[10.62%] h-[18.89%] absolute right-[58.34%] left-[31.04%] bottom-[69.55%] top-[11.56%] overflow-visible"
        style={{ opacity: "0.5", transform: "translate(-59.73px, -88.76px)" }}
        src="/login asset/group2.svg"
        alt="group2"
      />
            <img
        className="hidden sm:block w-[12.73%] h-[12.28%] absolute right-[65.42%] left-[21.84%] bottom-[59.47%] top-[28.25%] overflow-visible"
        style={{ mixBlendMode: "luminosity" }}
        src="/login asset/group9.svg"
        alt="group9"
      />
      <img
        className="w-[34.81%] h-[57.67%] absolute right-[15.3%] left-[49.9%] bottom-[32.06%] top-[10.28%] overflow-visible"
        style={{ mixBlendMode: "luminosity" }}
        src="/login asset/group3.svg"
        alt="group3"
      />
        <img
          className=" w-[8.11%] h-[7.83%] absolute right-[71.82%] left-[20.06%] bottom-[49.35%] top-[42.82%] overflow-visible"
          style={{ mixBlendMode: "luminosity" }}
          src="/login asset/group4.svg"
          alt="group4"
        />
        <img
          className=" w-[9.18%] h-[5.25%] absolute right-[20.16%] left-[70.66%] bottom-[19.63%] top-[75.12%] overflow-visible"
          style={{ mixBlendMode: "luminosity" }}
          src="/login asset/group5.svg"
          alt="group5"
        />
      <div
        className="bg-[rgba(88,130,193,0.28)] rounded-[28.46px] pt-10 pr-20 pb-10 pl-20 flex flex-col gap-[9px] items-center justify-start h-[615.55px] w-[500px] absolute left-[50%] top-[50%] overflow-hidden"
        style={{
          borderImage:
            "linear-gradient(135.59deg, rgba(88, 130, 193, 0.49) 0%,rgba(88, 130, 193, 0.11) 100%)",
          borderImageSlice: "1",
          transform: "translate(-50%, -50%)",
          backdropFilter: "blur(8.89px)",
          border: "none",
        }}
      >
        <img
          className="shrink-0 w-[250px] h-[150.97px] relative object-cover"
          src="/login asset/image-120.png"
          alt="image-120"
        />
        <div className="text-white text-center font-adlam text-2xl whitespace-nowrap w-full">
          Data Analytic System Hub
        </div>
        <div className="flex flex-col -ml-2 gap-6 items-start justify-start shrink-0 w-[250px] relative -translate-x-4">
          <div className="text-white text-left font-adlam text-2xl relative flex items-center justify-start">
            Login
          </div>
          <div className="shrink-0 w-[250px] h-[154.58px] static">
            <div className="flex flex-col gap-2 items-start justify-start absolute left-0 top-[55px]">
              <div className="text-white text-left font-gilroy-medium text-[13px] relative flex items-center justify-start">
                Username
              </div>
              <div className="bg-white  text-black rounded-sm border border-solid border-[#bcbec0] p-4 flex flex-row gap-2.5 items-center justify-start w-[280px] h-8 overflow-hidden">
                <input
                  type="text"
                  onChange={handleUsernameChange}
                  placeholder="Username"
                  className="text-black placeholder-gray-500 font-gilroy-medium text-[13px] w-full bg-transparent border-none outline-none"
                  onKeyDown={handleUsernameKeyDown}
                />
              </div>
            </div>
            <div className="flex flex-col gap-2 items-start justify-start absolute left-0 top-[127px]">
              <div className="text-white text-left font-gilroy-medium text-[13px] relative flex items-center justify-start">
                Password
              </div>
              <div className="bg-white text-black rounded-sm border border-solid border-[#bcbec0] p-4 flex flex-row items-center justify-between w-[280px] h-8 overflow-hidden">
                <input
                  type={passwordType}
                  onChange={handlePasswordChange}
                  placeholder="Password"
                  onKeyDown={(e) => { if (e.key === 'Enter') { handleLogin(); } }}
                  className="text-black placeholder-gray-500 font-gilroy-medium text-[13px] w-full bg-transparent border-none outline-none"
                  ref={passwordInputRef}
                />
                {passwordType === 'password' ? (
                  <EyeOff 
                    className="w-5 h-5 text-black cursor-pointer" 
                    onClick={togglePasswordVisibility} 
                  />
                ) : (
                  <Eye 
                    className="w-5 h-5 text-black cursor-pointer" 
                    onClick={togglePasswordVisibility} 
                  />
                )}
              </div>
            </div>
          </div>
          <button
            onClick={handleLogin}
            disabled={isLoading}
            className="login-page-button bg-[#003465] hover:bg-[#002345] text-white font-gilroy-bold text-base 
              flex items-center justify-center rounded-sm -ml-3
              pt-4 pr-12 pb-4 pl-12 w-[300px] h-10 overflow-hidden mx-auto
              transition-colors duration-200 disabled:opacity-50"
            style={{marginLeft:['-10px']}}
          >
            {isLoading ? "Signing in..." : "Sign in"}
          </button>
        </div>
      </div>
      <img
        className="w-[34.81%] h-[57.67%] absolute right-[78.58%] left-[-13.39%] bottom-[-20.44%] top-[62.78%] overflow-visible"
        style={{ opacity: "0.5", mixBlendMode: "luminosity" }}
        src="/login asset/group7.svg"
        alt="group7"
      />
      <img
        className="w-[37.66%] h-[21.55%] absolute right-[-22.61%] left-[84.95%] bottom-[-4.42%] top-[82.87%] overflow-visible"
        style={{ opacity: "0.5", mixBlendMode: "luminosity" }}
        src="/login asset/group8.svg"
        alt="group8"
      />

    </div>
  );
}

export default LoginPage;