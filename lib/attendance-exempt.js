/**
 * People who use the app but keep no attendance: no check-in or check-out, no
 * work timer, no late or absent marks, and no place in the attendance figures.
 * Tasks, plan, leave and admin access are unaffected. Lower-case emails.
 */
export const ATTENDANCE_EXEMPT_EMAILS = ['ayush@syncup.in'];

export function tracksAttendance(user) {
  return !ATTENDANCE_EXEMPT_EMAILS.includes(String(user?.email || '').toLowerCase());
}

/** Prisma filter on User: only people whose attendance is kept. */
export const TRACKED_USER = { email: { notIn: ATTENDANCE_EXEMPT_EMAILS } };

/** For route handlers: a 403 for someone who keeps no attendance, else null. */
export function attendanceBlocked(user) {
  if (tracksAttendance(user)) return null;
  return Response.json({ error: 'Attendance is switched off for your account.' }, { status: 403 });
}
