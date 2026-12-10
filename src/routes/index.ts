import { Router } from 'express';
import { adminRoutes } from './admin.routes';
import { appointmentRoutes } from './appointment.routes';
import { authRoutes } from './auth.routes';
import { facilityRoutes } from './facility.routes';
import { insuranceRoutes } from './insurance.routes';
import { navigatorRoutes } from './navigator.routes';
import { pharmacyRoutes } from './pharmacy.routes';
import { reportRoutes } from './report.routes';
import { userRoutes } from './user.routes';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    success: true,
    data: {
      service: 'MobiCare AI Backend',
      status: 'ok',
      timestamp: new Date().toISOString(),
    },
  });
});

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/facilities', facilityRoutes);
router.use('/insurance', insuranceRoutes);
router.use('/pharmacies', pharmacyRoutes);
router.use('/appointments', appointmentRoutes);
router.use('/reports', reportRoutes);
router.use('/navigator', navigatorRoutes);
router.use('/admin', adminRoutes);

export const apiRouter = router;
