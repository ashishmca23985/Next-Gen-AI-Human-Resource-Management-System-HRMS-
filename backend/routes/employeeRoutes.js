const express = require('express');
const { 
  getAllEmployees, 
  createEmployee, 
  updateEmployee,
  deleteEmployee,
  markAttendance, 
  addPerformance,
  getStats,
  getMyProfile,
  updateMyProfile
} = require('../controllers/employeeController');
const { verifyToken, authorizeRole } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', verifyToken, authorizeRole(['Admin', 'HR']), getAllEmployees);
router.post('/', verifyToken, authorizeRole(['Admin']), createEmployee);
router.get('/me/profile', verifyToken, authorizeRole(['Employee', 'Admin']), getMyProfile);
router.put('/me/profile', verifyToken, authorizeRole(['Employee', 'Admin']), updateMyProfile);
router.get('/stats', verifyToken, authorizeRole(['Admin', 'HR']), getStats);
router.put('/:id', verifyToken, authorizeRole(['Admin']), updateEmployee);
router.delete('/:id', verifyToken, authorizeRole(['Admin']), deleteEmployee);
router.post('/:id/attendance', verifyToken, markAttendance);
router.post('/:id/performance', verifyToken, authorizeRole(['Admin', 'HR']), addPerformance);

module.exports = router;
