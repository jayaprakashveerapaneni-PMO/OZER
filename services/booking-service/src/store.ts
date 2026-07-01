import { Booking, CancellationLogEntry } from "@ozer/shared-types";

/**
 * In-memory booking store. Production replaces this with the transactional
 * database described in the Technical & Non-Functional Requirements page,
 * behind the same interface.
 */
export class BookingStore {
  private bookings: Map<string, Booking> = new Map();

  save(booking: Booking): void {
    this.bookings.set(booking.bookingId, booking);
  }

  get(bookingId: string): Booking | undefined {
    return this.bookings.get(bookingId);
  }

  /** FR-09: log every cancellation with timestamp, initiator, and reason code. */
  cancel(bookingId: string, entry: Omit<CancellationLogEntry, "timestamp">): Booking | undefined {
    const booking = this.bookings.get(bookingId);
    if (!booking) return undefined;

    booking.status = "CANCELLED";
    booking.cancellationLog.push({ ...entry, timestamp: new Date().toISOString() });
    this.bookings.set(bookingId, booking);
    return booking;
  }
}
