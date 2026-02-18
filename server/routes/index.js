import express from 'express';
import roleRoutes from './roleRoutes.js';

const router = express.Router();

// Mount role routes
router.use('/db', roleRoutes);

export default router;