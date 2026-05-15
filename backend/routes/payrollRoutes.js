const express = require('express');
const { verifyToken, authorizeRole } = require('../middleware/authMiddleware');
const {
  createPayroll,
  getPayrolls,
  getMyPayrolls,
  getPayslipPdf
} = require('../controllers/payrollController');

const router = express.Router();

router.post('/', verifyToken, authorizeRole(['Admin', 'HR']), createPayroll);
router.get('/', verifyToken, authorizeRole(['Admin', 'HR']), getPayrolls);
router.get('/me', verifyToken, authorizeRole(['Employee']), getMyPayrolls);
router.get('/:id/payslip', verifyToken, getPayslipPdf);

module.exports = router;
