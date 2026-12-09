/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { localDb } from './localDb';

export async function logAction(
  action: string,
  targetId: string,
  targetType: 'evaluation' | 'user' | 'teacher' | 'config',
  details: string
) {
  try {
    const activeProfile = localDb.getActiveProfile();
    localDb.addAuditLog({
      userId: activeProfile.uid,
      userName: activeProfile.name || activeProfile.email || 'مستخدم عام',
      action,
      targetId,
      targetType,
      details,
    });
  } catch (error) {
    console.error('Failed to log audit action:', error);
  }
}
