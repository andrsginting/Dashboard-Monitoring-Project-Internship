import express from 'express';
const router = express.Router();

// Get all roles
router.get('/roles', async (req, res) => {
  try {
    const roles = await req.app.get('db').all('SELECT role, permission FROM roles');
    res.json({
      success: true,
      roles: roles.map(role => ({
        name: role.role,
        permissions: role.role === 'admin' ? 'all' : JSON.parse(role.permission || '[]'),
        is_system_role: role.role === 'admin'
      }))
    });
  } catch (error) {
    console.error('Error getting roles:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Create new role
router.post('/roles', async (req, res) => {
  try {
    const { role_name, permissions } = req.body;
    if (role_name === 'admin') {
      return res.status(400).json({ success: false, error: 'Cannot modify admin role' });
    }

    const permissionStr = JSON.stringify(permissions);
    await req.app.get('db').run(
      'INSERT INTO roles (role, permission) VALUES (?, ?)',
      [role_name, permissionStr]
    );
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update role
router.put('/roles/:name', async (req, res) => {
  try {
    const { permissions } = req.body;
    const roleName = req.params.name;

    if (roleName === 'admin') {
      return res.status(400).json({ success: false, error: 'Cannot modify admin role' });
    }

    const permissionStr = JSON.stringify(permissions);
    await req.app.get('db').run(
      'UPDATE roles SET permission = ? WHERE role = ?',
      [permissionStr, roleName]
    );
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete role
router.delete('/roles/:name', async (req, res) => {
  try {
    const roleName = req.params.name;
    if (roleName === 'admin') {
      return res.status(400).json({ success: false, error: 'Cannot delete admin role' });
    }

    await req.app.get('db').run('DELETE FROM roles WHERE role = ?', [roleName]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;