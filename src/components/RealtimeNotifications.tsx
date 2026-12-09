import React, { useEffect } from 'react';
import { localDb, toMillisSafe } from '../lib/localDb';
import { useAuth } from '../contexts/AuthContext';
import { UserRole } from '../types';
import toast from 'react-hot-toast';

export const RealtimeNotifications: React.FC = () => {
  const { profile } = useAuth();

  useEffect(() => {
    if (!profile) return;

    const rolesToNotify = [
      UserRole.ADMIN,
      UserRole.SUPERVISION_DIRECTOR,
      UserRole.SCHOOL_DIRECTOR,
      UserRole.SUPERVISOR,
    ];

    if (!rolesToNotify.includes(profile.role)) return;

    const checkStaleEvaluations = () => {
      try {
        const evaluations = localDb.getEvaluations();
        const fourteenDaysAgo = Date.now() - 14 * 24 * 60 * 60 * 1000;

        const staleItems = evaluations.filter((e) => {
          if (e.status !== 'draft' && e.status !== 'submitted') return false;
          const createdAt = toMillisSafe(e.createdAt);
          return createdAt > 0 && createdAt < fourteenDaysAgo;
        });

        if (staleItems.length > 0) {
          toast.error(
            <div className="text-right" dir="rtl">
              <p className="font-bold text-sm">تنبيه: تقييمات متأخرة</p>
              <p className="text-xs text-white/60">
                هناك {staleItems.length} تقييم (مسودة أو بانتظار اعتماد) مضى عليها أكثر من أسبوعين.
              </p>
            </div>,
            { duration: 8000, icon: '⚠️' }
          );
        }
      } catch (e) {
        console.error('Error checking stale evaluations:', e);
      }
    };

    const timer = setTimeout(checkStaleEvaluations, 3000);
    return () => clearTimeout(timer);
  }, [profile]);

  return null;
};
