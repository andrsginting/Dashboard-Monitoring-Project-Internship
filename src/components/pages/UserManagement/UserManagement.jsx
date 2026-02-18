"use client"

import { useState, useEffect } from "react"
import { Users, UserPlus, Key, AlertCircle, Trash2, Settings } from "lucide-react"
import Navbar from "../navbar/navbar"
import Headbar from "../headbar/headbar"
import { getAllUsers, createUser, resetPassword, deleteUser, resetToDefault } from "../../../utils/auth"
import { useNavigate } from 'react-router-dom';
import { roleService } from "../../../services/roleService";

const Card = ({ children, className = "" }) => (
  <div className={`bg-white dark:bg-gray-800 rounded-lg
         !shadow-[0_4px_12px_rgba(0,0,0,0.08)] dark:shadow-[0_4px_12px_rgba(0,0,0,0.3)]
          !inset-shadow-xs
          !drop-shadow-md
    border border-gray-100 dark:border-gray-700 ${className}`}>
    {children}
  </div>
)

const CardHeader = ({ children, className = "" }) => (
  <div className={`p-6 pb-0 ${className}`}>{children}</div>
)

const CardContent = ({ children, className = "" }) => (
  <div className={`p-6 ${className}`}>{children}</div>
)

const Button = ({ children, variant = "primary", className = "", ...props }) => {
  const baseStyle = "w-full py-2.5 px-4 rounded-md transition-all duration-200 font-medium shadow-md hover:shadow-lg active:shadow-sm transform hover:-translate-y-0.5 active:translate-y-0"
  const variants = {
    primary: "bg-blue-500 hover:bg-blue-600 text-white shadow-blue-500/30",
    success: "bg-green-500 hover:bg-green-600 text-white shadow-green-500/30",
    warning: "border-2 border-yellow-500 text-yellow-600 hover:bg-yellow-50 dark:hover:bg-yellow-900/20 shadow-yellow-500/30"
  }
  return (
    <button className={`${baseStyle} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  )
}

const UserManagement = () => {
  const navigate = useNavigate();
  const [newUser, setNewUser] = useState({ username: "", password: "", role: "user" })
  const [resetPasswordState, setResetPasswordState] = useState({
    username: "",
    oldPassword: "",
    newPassword: "",
  })
  const [forgotPasswordUsername, setForgotPasswordUsername] = useState("");
  const [showForgotPasswordForm, setShowForgotPasswordForm] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isLoading, setIsLoading] = useState({
    createUser: false,
    resetPassword: false,
    forgetPassword: false,
  })
  const [users, setUsers] = useState([])
  const [userRole, setUserRole] = useState('user')
  const [roles, setRoles] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      const role = localStorage.getItem('userRole');
      setUserRole(role);
      
      try {
        // Fetch roles
        const rolesData = await roleService.getAllRoles();
        setRoles(rolesData || []);
        
        // Fetch users only if admin
        if (role === 'admin') {
          const response = await getAllUsers();
          if (response.success) {
            setUsers(response.users);
          }
        }
      } catch (error) {
        console.error("Error fetching data:", error);
      }
    };
    
    fetchData();
  }, []);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setIsLoading({ ...isLoading, createUser: true });
    
    try {
      const currentUserRole = localStorage.getItem('userRole');
      if (currentUserRole !== 'admin') {
        throw new Error('Unauthorized');
      }
      
      await createUser(newUser.username, newUser.password, newUser.role);
      setNewUser({ username: "", password: "", role: "user" });
      window.location.reload();
    } catch (error) {
      console.error("Error creating user:", error);
      alert(error.message || "Failed to create user");
    } finally {
      setIsLoading({ ...isLoading, createUser: false });
    }
  }

  const handleResetPassword = async (e) => {
    e.preventDefault()
    setIsLoading({ ...isLoading, resetPassword: true })

    try {
      const result = await resetPassword(
        resetPasswordState.username,
        resetPasswordState.oldPassword,
        resetPasswordState.newPassword
      );

      if (result.success) {
        alert("Password reset successfully")
        setResetPasswordState({ username: "", oldPassword: "", newPassword: "" })
      } else {
        alert(result.error || "Failed to reset password")
      }
    } catch (error) {
      console.error("Reset password error:", error);
      alert("Error resetting password")
    } finally {
      setIsLoading({ ...isLoading, resetPassword: false })
    }
  }

  const handleDeleteUser = async (username) => {
    if (username === "admin") {
      alert("Cannot delete admin user");
      return;
    }

    if (window.confirm(`Are you sure you want to delete user ${username}?`)) {
      try {
        const success = await deleteUser(username);
        if (success) {
          const response = await getAllUsers();
          setUsers(response?.users || []);
          alert("User deleted successfully");
        } else {
          alert("Failed to delete user. Please check if the user exists.");
        }
      } catch (error) {
        console.error("Delete user error:", error);
        alert("Error deleting user. Please check the console for details.");
      }
    }
  }

  const handleForgotPassword = async () => {
    if (!forgotPasswordUsername) {
      alert("Please enter username");
      return;
    }

    setIsLoading({ ...isLoading, forgetPassword: true });

    try {
      const result = await resetToDefault(forgotPasswordUsername);
      if (result.success) {
        alert('Password has been reset to default');
        setForgotPasswordUsername("");
      } else {
        alert(result.error || "User not found");
      }
    } catch (error) {
      console.error("Reset password error:", error);
      alert("Error resetting password");
    } finally {
      setIsLoading({ ...isLoading, forgetPassword: false });
    }
  };

  const UserListSection = () => (
    <div className="overflow-x-auto">
      <div className="max-h-[300px]  overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-600 scrollbar-track-transparent">
        <table className="w-full">
          <thead className="sticky !border-b top-0 bg-gray-200 dark:bg-gray-600 z-10">
            <tr className="border-b dark:border-gray-700">
              <th className="px-4 py-2 text-left">Username</th>
              <th className="px-4 py-2 text-left">Role</th>
              <th className="px-4 py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y  divide-gray-200 dark:divide-gray-700">
            {Array.isArray(users) && users.map((user) => (
              <tr key={user.username} className="hover:bg-gray-50 !border-b dark:hover:bg-gray-700/50">
                <td className="px-4 py-3">{user.username}</td>
                <td className="px-4 py-3">{user.role}</td>
                <td className="px-4 py-3 text-right">
                  {user.username !== "admin" && (
                    <button
                      onClick={() => handleDeleteUser(user.username)}
                      className="text-red-500 hover:text-red-700 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  // Only render change password form for regular users (not admin)
  if (userRole !== 'admin') {
    return (
      <div className="flex flex-col h-screen overflow-hidden bg-white dark:bg-[#121212]">
        <Headbar 
          isMobileMenuOpen={isMobileMenuOpen}
          setIsMobileMenuOpen={setIsMobileMenuOpen}
        />
        <div className="flex-1 overflow-x-hidden p-4 sm:p-2 mt-4 sm:mt-4 pb-10 sm:ml-[125px]">
          <div className="container mx-auto">
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center">
                <Users className="w-8 h-8 mr-3 text-[#003465]" />
                User Management
              </h1>
              <p className="mt-2 text-gray-600 dark:text-gray-400">
                Create new users and manage passwords
              </p>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {/* Reset Password Form for own account only */}
              <Card>
                <CardHeader>
                  <h2 className="text-2xl font-semibold flex items-center text-gray-900 dark:text-white">
                    <Key className="w-5 h-5 mr-2 text-blue-500" />
                    Change Password
                  </h2>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleResetPassword} className="space-y-4">
                    <input
                      type="hidden"
                      value={localStorage.getItem('loggedInUser') || ''}
                      onChange={() => {}}
                    />
                    <div className="space-y-2">
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Current Password
                      </label>
                      <input
                        type="password"
                      className="w-full p-2 rounded-md bg-white dark:bg-gray-700 
                        text-gray-900 dark:text-white !border !border-gray-300  dark:border-gray-600
                        focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder=" Enter Current Password"
                        value={resetPasswordState.oldPassword}
                        onChange={(e) => setResetPasswordState({ 
                          ...resetPasswordState, 
                          oldPassword: e.target.value,
                          username: localStorage.getItem('loggedInUser') || ''
                        })}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="block text-sm font-medium">
                        New Password
                      </label>
                      <input
                      className="w-full p-2 rounded-md bg-white dark:bg-gray-700 
                        text-gray-900 dark:text-white !border !border-gray-300 dark:border-gray-600
                        focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder=" Enter New Password"
                        type="password"
                        value={resetPasswordState.newPassword}
                        onChange={(e) => setResetPasswordState({
                          ...resetPasswordState,
                          newPassword: e.target.value 
                        })}
                        required
                      />
                    </div>
                    <Button type="submit" variant="success">
                      Change Password
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
        <Navbar 
          isMobileMenuOpen={isMobileMenuOpen}
          onCloseMobileMenu={() => setIsMobileMenuOpen(false)}
        />
      </div>
    );
  }

  // Admin View
  return (
    <div className="flex flex-col h-screen overflow-hidden bg-white dark:bg-[#121212]">
      <Headbar 
        isMobileMenuOpen={isMobileMenuOpen}
        setIsMobileMenuOpen={setIsMobileMenuOpen}
      />
      <div className="flex-1 overflow-x-hidden p-4 sm:p-2 mt-4 sm:mt-4 pb-10 sm:ml-[125px]">
        <div className="container mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center">
              <Users className="w-8 h-8 mr-3 text-[#003465]" />
              User Management
            </h1>
            <p className="mt-2 text-gray-600 dark:text-gray-400">
              Create new users and manage passwords
            </p>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {/* User List Card */}
            <Card>
              <CardHeader>
                <h2 className="text-2xl font-semibold flex items-center text-gray-900 dark:text-white">
                  <Users className="w-5 h-5 mr-2 text-[#003465]" />
                  User List
                </h2>
              </CardHeader>
              <CardContent>
                <UserListSection />
              </CardContent>
            </Card>

            {/* Create User Form */}
            <Card>
              <CardHeader>
                <h2 className="text-2xl font-semibold flex items-center text-gray-900 dark:text-white">
                  <UserPlus className="w-5 h-5 mr-2 text-blue-500" />
                  Create New User
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Add a new user to the system
                </p>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateUser} className="space-y-4">
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Username
                    </label>
                    <input
                      type="text"
                      value={newUser.username}
                      onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
                      className="w-full p-2 !border rounded-md bg-white dark:bg-gray-700 
                        text-gray-900 dark:text-white !border-gray-300 dark:border-gray-600
                        focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder=" Enter username"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Password
                    </label>
                    <input
                      type="password"
                      value={newUser.password}
                      onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                      className="w-full p-2 !border rounded-md bg-white dark:bg-gray-700 
                        text-gray-900 dark:text-white border-gray-300 dark:border-gray-600
                        focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder=" Enter password"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Role
                    </label>
                    <div className="flex items-center gap-2">
                      <select
                        value={newUser.role}
                        onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                        className="flex-1 w-full p-2 !border rounded-md bg-white dark:bg-gray-700 
                          text-gray-900 dark:text-white border-gray-300 dark:border-gray-600
                          focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        required
                      >
                        <option value="">Select role</option>
                        <option value="admin">admin</option>
                        {roles.filter(role => role.name !== 'admin').map((role) => (
                          <option key={role.name} value={role.name}>
                            {role.name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => navigate('/role-management')}
                        className="px-4 py-2 min-w-[140px] !bg-blue-600 !text-white rounded-lg hover:bg-blue-700 
                          transition-colors shadow-md hover:shadow-lg flex items-center justify-center font-medium gap-2"
                      >
                        <Settings className="w-4 h-4" />
                        Manage Roles
                      </button>
                    </div>
                  </div>
                  <Button
                    type="submit"
                    variant="primary"
                    disabled={isLoading.createUser}
                    className="w-full inline-flex items-center justify-center 
                    !bg-blue-600 !hover:bg-blue-700 
                    dark:bg-blue-700 dark:hover:bg-blue-800
                     !text-white !py-2 !px-4 !rounded-md hover:shadow-lg 
                     !transition-colors duration-200">
                    {isLoading.createUser ? "Creating..." : "Create User"}
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Reset Password Form */}
            <Card>
              <CardHeader>
                <h2 className="text-2xl font-semibold flex items-center text-gray-900 dark:text-white">
                  <Key className="w-5 h-5 mr-2 text-blue-500" />
                  Password Management
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Reset or recover user passwords
                  </p>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleResetPassword} className="space-y-4">
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Username
                    </label>
                    <input
                      type="text"
                      value={resetPasswordState.username}
                      onChange={(e) => setResetPasswordState({ ...resetPasswordState, username: e.target.value })}
                      className="w-full p-2 !border rounded-md bg-white dark:bg-gray-700 
                        text-gray-900 dark:text-white border-gray-300 dark:border-gray-600
                        focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder=" Enter username"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Current Password
                    </label>
                    <input
                      type="password"
                      value={resetPasswordState.oldPassword}
                      onChange={(e) => setResetPasswordState({ ...resetPasswordState, oldPassword: e.target.value })}
                      className="w-full p-2 !border rounded-md bg-white dark:bg-gray-700 
                        text-gray-900 dark:text-white border-gray-300 dark:border-gray-600
                        focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder=" Enter current password"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      New Password
                    </label>
                    <input
                      type="password"
                      value={resetPasswordState.newPassword}
                      onChange={(e) => setResetPasswordState({ ...resetPasswordState, newPassword: e.target.value })}
                      className="w-full p-2 !border rounded-md bg-white dark:bg-gray-700 
                        text-gray-900 dark:text-white border-gray-300 dark:border-gray-600
                        focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder=" Enter new password"
                      required
                    />
                  </div>
                  <Button
                    type="submit"
                    variant="success"
                    disabled={isLoading.resetPassword}
                    className="w-full inline-flex items-center justify-center 
                    !bg-blue-600 !hover:bg-blue-700 
                    dark:bg-blue-700 dark:hover:bg-blue-800
                     !text-white !py-2 !px-4 !rounded-md hover:shadow-lg 
                     !transition-colors duration-200"
                  >
                    {isLoading.resetPassword ? "Resetting..." : "Reset Password"}
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Add new separate card for Reset to Default */}
            <Card>
              <CardHeader>
                <h2 className="text-2xl font-semibold flex items-center text-gray-900 dark:text-white">
                  <AlertCircle className="w-5 h-5 mr-2 text-yellow-500" />
                  Reset Password to Default
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Reset user password to default
                </p>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Username
                    </label>
                    <input
                      type="text"
                      value={forgotPasswordUsername}
                      onChange={(e) => setForgotPasswordUsername(e.target.value)}
                      className="w-full p-2 !border rounded-md bg-white dark:bg-gray-700 
                        text-gray-900 dark:text-white !border-gray-300 dark:border-gray-600
                        focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder=" Enter username to reset password"
                    />
                  </div>
                  <Button
                    variant="warning"
                    onClick={handleForgotPassword}
                    disabled={isLoading.forgetPassword || !forgotPasswordUsername}
                    className="w-full inline-flex items-center justify-center 
                    !bg-blue-600 !hover:bg-blue-700 
                    dark:bg-blue-700 dark:hover:bg-blue-800
                     !text-white !py-2 !px-4 !rounded-md hover:shadow-lg 
                     !transition-colors duration-200"
                  >
                    {isLoading.forgetPassword ? "Resetting..." : "Reset to Default Password"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
      <Navbar 
        isMobileMenuOpen={isMobileMenuOpen}
        onCloseMobileMenu={() => setIsMobileMenuOpen(false)}
      />
    </div>
  )
}

export default UserManagement