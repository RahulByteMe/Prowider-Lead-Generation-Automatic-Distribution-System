import { publishEvent } from "../events";
import { LeadAssignment, type ILeadAssignment } from "../models";
import { ensureSeeded } from "../seed";
import type { NotificationResult } from "./types";

export async function deliverNotification(
  assignment: ILeadAssignment,
  options?: { simulateFailure?: boolean }
): Promise<NotificationResult> {
  const shouldFail = Boolean(options?.simulateFailure);
  const attempts = (assignment.notificationAttempts ?? 0) + 1;

  if (shouldFail) {
    const errorMsg = `Simulated SMTP delivery failure for ${assignment.providerCode} (attempt ${attempts})`;
    await LeadAssignment.updateOne(
      { _id: assignment._id },
      {
        $set: {
          notificationStatus: "FAILED",
          notificationError: errorMsg,
          notificationAttempts: attempts,
          lastNotificationAt: new Date(),
        },
      }
    );
    return {
      assignmentId: String(assignment._id),
      providerCode: assignment.providerCode,
      status: "FAILED",
      error: errorMsg,
    };
  }

  await LeadAssignment.updateOne(
    { _id: assignment._id },
    {
      $set: {
        notificationStatus: "SENT",
        notificationError: null,
        notificationAttempts: attempts,
        lastNotificationAt: new Date(),
      },
    }
  );
  return {
    assignmentId: String(assignment._id),
    providerCode: assignment.providerCode,
    status: "SENT",
    error: null,
  };
}

export async function retryFailedNotifications(
  assignmentId?: string
): Promise<{
  retried: number;
  succeeded: number;
  results: NotificationResult[];
}> {
  await ensureSeeded();

  const query = assignmentId
    ? { _id: assignmentId, notificationStatus: "FAILED" }
    : { notificationStatus: "FAILED" };

  const failedAssignments = await LeadAssignment.find(query);
  const results: NotificationResult[] = [];
  let succeeded = 0;

  for (const assignment of failedAssignments) {
    const res = await deliverNotification(assignment, {
      simulateFailure: false,
    });
    results.push(res);
    if (res.status === "SENT") succeeded++;
  }

  if (failedAssignments.length > 0) {
    await publishEvent(
      "NOTIFICATION_RETRIED",
      `Retried ${failedAssignments.length} failed notification(s): ${succeeded} sent`
    );
  }

  return { retried: failedAssignments.length, succeeded, results };
}
