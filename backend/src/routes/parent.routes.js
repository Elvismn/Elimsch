const express = require('express');
const { z } = require('zod');
const validate = require('../middleware/validate');
const { protect, restrictTo } = require('../middleware/auth');
const ctrl = require('../controllers/parent.controller');

const router = express.Router();

const createSchema = z.object({
  name: z.string().min(1),
  phone: z.string().min(5),
  email: z.string().email().optional().nullable(),
  address: z.string().optional().nullable(),
  relationship: z.enum(['mother', 'father', 'guardian', 'other']).optional(),
  isActive: z.boolean().optional(),
});

const updateSchema = createSchema.partial();

router.use(protect, restrictTo('admin'));

router.post('/', validate(createSchema), ctrl.createParent);
router.get('/', ctrl.listParents);
router.get('/:id', ctrl.getParent);
router.patch('/:id', validate(updateSchema), ctrl.updateParent);
router.delete('/:id', ctrl.deleteParent);

module.exports = router;