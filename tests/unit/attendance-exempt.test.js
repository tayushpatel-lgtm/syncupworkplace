import { describe, it, expect } from 'vitest';
import { tracksAttendance, attendanceBlocked } from '../../lib/attendance-exempt';

describe('attendance exemption', () => {
  it('exempts the listed email, whatever its case', () => {
    expect(tracksAttendance({ email: 'ayush@syncup.in' })).toBe(false);
    expect(tracksAttendance({ email: 'Ayush@Syncup.in' })).toBe(false);
  });

  it('keeps attendance for everyone else', () => {
    expect(tracksAttendance({ email: 'sahil@syncup.in' })).toBe(true);
    expect(tracksAttendance(null)).toBe(true);
    expect(attendanceBlocked({ email: 'sahil@syncup.in' })).toBe(null);
  });

  it('refuses attendance actions for the exempt', () => {
    expect(attendanceBlocked({ email: 'ayush@syncup.in' }).status).toBe(403);
  });
});
