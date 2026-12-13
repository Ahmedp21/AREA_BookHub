import { useState } from 'react';
import { accountService } from '../services/accountService';

export function useAdminApprovalNotice(user, isReadOnlyOversight) {
  const [dismissed, setDismissed] = useState(false);
  const approval = user?.adminApprovalNotification;
  const approvalNotice =
    !isReadOnlyOversight && approval && !approval.read && !dismissed
      ? {
          id: approval.id,
          title: approval.title,
          detail: approval.detail,
          time: approval.approvedAt || 'Just now',
          read: false,
        }
      : null;

  const dismissApprovalNotice = () => {
    setDismissed(true);
    if (user?.email) {
      accountService.markAdminApprovalNoticeRead(user.email);
    }
  };

  return { approvalNotice, dismissApprovalNotice };
}
