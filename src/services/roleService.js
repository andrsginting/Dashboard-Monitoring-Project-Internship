const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';

export const roleService = {
  async getAllRoles() {
    const response = await fetch(`${BACKEND_URL}/api/db/roles`);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    return data.roles;
  },

  async createRole(role_name, permissions) {
    const response = await fetch(`${BACKEND_URL}/api/db/roles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        role_name, 
        permissions
      })
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to create role');
    }
    
    return await response.json();
  },

  async updateRole(role_name, permissions) {
    const response = await fetch(`${BACKEND_URL}/api/db/roles/${role_name}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        permissions
      })
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to update role');
    }
    
    return await response.json();
  },

  async deleteRole(role_name) {
    const response = await fetch(`${BACKEND_URL}/api/db/roles/${role_name}`, {
      method: 'DELETE'
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to delete role');
    }
    
    return await response.json();
  }
};