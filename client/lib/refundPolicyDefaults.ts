export type RefundKeyTerms = {
  stayFreeCancelHours: number;
  diningFreeCancelHours: number;
  spaFreeCancelHours: number;
  spaLateChargePercent: number;
  eventFullRefundDays: number;
  eventNoRefundHours: number;
  refundProcessingWorkingDays: number;
};

export type RefundPolicy = {
  general: string;
  stays: string;
  dining: string;
  spa: string;
  events: string;
  keyTerms: RefundKeyTerms;
};

export const buildDefaultRefundPolicy = (hotelName: string): RefundPolicy => ({
  keyTerms: {
    stayFreeCancelHours: 48,
    diningFreeCancelHours: 2,
    spaFreeCancelHours: 24,
    spaLateChargePercent: 50,
    eventFullRefundDays: 7,
    eventNoRefundHours: 48,
    refundProcessingWorkingDays: 14,
  },
  general: `This policy explains how cancellations, changes, and refunds work for ${hotelName} room bookings, dining orders, spa treatments, and event tickets. The rules that apply to a purchase are the ones shown when you book or order, and they are summarized on this page.

To cancel or change a booking, order, treatment, or ticket, contact us using the details on this page. A cancellation takes effect when we receive your request, and we will confirm it to you in writing.

Approved refunds are returned to the original payment method where the payment provider allows it. Refunds can take up to 14 working days to appear, depending on your bank or card issuer. Payment-provider fees are non-refundable unless we state otherwise before you pay.

Nothing in this policy limits any right you have under applicable consumer protection law. If we refuse a refund, we will tell you the reason in writing.`,
  stays: `Free cancellation: you can cancel or change a room booking free of charge up to 48 hours before the scheduled check-in time.

Late cancellation and no-shows: if you cancel within 48 hours of check-in, or do not arrive and do not cancel, the first night is charged.

Early departure: you are charged for the remaining booked nights unless we are able to resell the room for those nights, in which case those nights are refunded.

Changes to dates or room type: changes requested at least 48 hours before check-in are free when a room is available at the same rate. Any difference in price is charged or refunded.

Group bookings and promotional rates: the cancellation terms shown when you book apply.`,
  dining: `Paid menu orders can be cancelled free of charge before the kitchen starts preparing them. Once preparation has started, or the order has been served, it cannot be cancelled and is not refundable.

Meals pre-ordered for a set time can be cancelled free of charge at least 2 hours before that time.

If an item is missing, incorrect, or not fit to eat, tell us straight away. We will replace the item or refund it.`,
  spa: `Treatments cancelled or rescheduled at least 24 hours before the appointment are refunded in full, or can be moved free of charge.

Treatments cancelled less than 24 hours before the appointment, and no-shows, are charged 50% of the treatment price.

If you arrive late, the treatment is shortened to end at the scheduled time, and the full price remains payable.`,
  events: `Event tickets are refunded in full if you request a refund at least 7 days before the event starts.

Between 7 days and 48 hours before the event, you may transfer your ticket to another person free of charge. Tickets cannot be refunded within 48 hours of the event, unless the event is cancelled or changed as described below.

If the event is cancelled, or moved to a date or venue you cannot attend, you receive a full refund, including any booking fee charged. If the organizer significantly changes the time or venue, you may request a refund within 7 days of the change.`,
});
