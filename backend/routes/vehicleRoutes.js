const express = require('express');
const vehicleController = require('../controllers/vehicleController');
const { protect, optionalAuth, authorize } = require('../middleware/authMiddleware');
const { uploadVehicleImages } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.get('/availability', vehicleController.checkAvailability);
router.get('/', optionalAuth, vehicleController.listVehicles);
router.get('/:id', vehicleController.getVehicle);
router.post(
  '/',
  protect,
  authorize('admin', 'dealer'),
  uploadVehicleImages.array('images', 8),
  vehicleController.createVehicle
);
router.put(
  '/:id',
  protect,
  authorize('admin', 'dealer'),
  uploadVehicleImages.array('images', 8),
  vehicleController.updateVehicle
);
router.delete('/:id', protect, authorize('admin', 'dealer'), vehicleController.deleteVehicle);

module.exports = router;
