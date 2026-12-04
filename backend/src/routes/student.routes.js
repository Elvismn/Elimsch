const express = require('express');
const { z } = require('zod');
const validate = require('../middleware/validate');
const { protect, restrictTo } = require('../middleware/auth');
const ctrl = require('../controllers/student.controller');

const router = express.Router();

const assignmentSchema = z.object({
  routeId: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid routeId'),
  stopId: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid stopId'),
});

const createSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  parentId: z.string().regex(/^[a-f\d]{24}$/i),
  amAssignment: assignmentSchema.optional().nullable(),
  pmAssignment: assignmentSchema.optional().nullable(),
  gradeOrClass: z.string().optional(),
});

const updateSchema = createSchema.partial();

router.use(protect, restrictTo('admin'));

router.post('/', validate(createSchema), ctrl.createStudent);
router.get('/', ctrl.listStudents);
router.get('/:id', ctrl.getStudent);
router.patch('/:id', validate(updateSchema), ctrl.updateStudent);
router.delete('/:id', ctrl.deleteStudent);

module.exports = router;