const express = require('express');
const router = express.Router();
const {
  getAllDepartments,
  getDepartmentById,
  createDepartment,
  updateDepartment,
  deleteDepartment,
} = require('../../controllers/departmentController');
const { protect } = require('../../middleware/authMiddleware.js');
const { adminOnly } = require('../../middleware/roleMiddleware.js');


// All routes require authentication
router.use(protect);

router.get('/', getAllDepartments);
router.get('/:id', getDepartmentById);
router.post('/', adminOnly, createDepartment);
router.put('/:id', adminOnly, updateDepartment);
router.delete('/:id', adminOnly, deleteDepartment);

module.exports = router;
