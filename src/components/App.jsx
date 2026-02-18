import React, { useEffect } from "react";
import { BrowserRouter } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { AuthProvider } from '../contexts/AuthContext';
import AppRoutes from './AppRoutes';  // Changed to default import
import "./styles.css";
import "./tailwind.css";
import { isAuthenticated } from "../utils/auth";

// Add ProtectedRoute component
const ProtectedRoute = ({ children }) => {
  const location = useLocation();

  useEffect(() => {
    // Prevent back navigation on protected routes
    window.history.pushState(null, '', window.location.href);
    window.onpopstate = function() {
      window.history.pushState(null, '', window.location.href);
    };

    return () => {
      window.onpopstate = null;
    };
  }, [location]);

  if (!isAuthenticated()) {
    return <Navigate to="/" replace state={{ from: location }} />;
  }

  return children;
};

export default function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="light">
      <BrowserRouter>
        <AuthProvider>
          <div className="min-h-screen flex flex-col font-adlam">
            <AppRoutes />
          </div>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}
