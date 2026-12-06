import express from "express";
import cors from "cors";
import { handleDemo } from "./routes/demo.js";
import {
  cancelFlutterwavePayment,
  createFlutterwaveHostedSession,
  handleFlutterwaveWebhook,
  verifyFlutterwavePayment,
} from "./routes/flutterwave.js";
import {
  cancelSpecialEventPayment,
  confirmFreeSpecialEventBooking,
  createSpecialEventBooking,
  handleSpecialEventWebhook,
  prepareSpecialEventPayment,
  verifySpecialEventPayment,
} from "./routes/specialEvents.js";
import {
  cancelHotelBookingHold,
  cancelHotelBookingPayment,
  createHotelBooking,
  createHotelPaymentSession,
  getExchangeRates,
  handleHotelBookingWebhook,
  recoverHotelBooking,
  verifyHotelBookingPayment,
} from "./routes/hotelBookings.js";
import { createMenuOrder } from "./routes/menuOrders.js";
import {
  acceptLifeJourneyGuestInvitation,
  assignLifeJourneyEpisode,
  createLifeJourneyEpisode,
  createLifeJourneyGuestInvitation,
  getLifeJourneyAdminEpisodes,
  getLifeJourneyAdminGuests,
  getLifeJourneyEpisodes,
  revokeLifeJourneyAssignment,
  revokeLifeJourneyGuestInvitation,
  updateLifeJourneyEpisode,
} from "./routes/lifeJourneyPodcast.js";
import { submitHotelNewsletter } from "./routes/hotelNewsletter.js";
import {
  cancelHotelSpaPayment,
  createHotelSpaBooking,
  createHotelSpaPaymentSession,
  deleteHotelSpaService,
  getHotelSpaAvailability,
  getHotelSpaServices,
  getHotelSpaServicesForManagement,
  saveHotelSpaService,
  verifyHotelSpaPayment,
} from "./routes/hotelSpa.js";
import {
  activatePlatformHotel,
  getPlatformAdminStatus,
  getPlatformHotels,
  onboardPlatformHotel,
  verifyPlatformHotelDomain,
} from "./routes/platformAdminHotels.js";
import {
  getHotelTenant,
  saveHotelContactDetails,
  getHotelRewards,
  updateHotelRewardsEnrollment,
  getPublicHotelBookingData,
  getPublicHotelOffers,
  getPublicRefundPolicy,
  getRefundPolicyForManagement,
  saveRefundPolicy,
  checkHotelOfferManagementAccess,
  getHotelOffersForManagement,
  saveHotelOffer,
  submitHotelComplaint,
  getPublicHotelDisplayOffers,
  getHotelDisplayOffersForManagement,
  saveHotelDisplayOffer,
  deleteHotelDisplayOffer,
  getPublicMenuItems,
  getPublicMenuVideo,
  requestHotelMenuAvailability,
  getPublicSpecialEvents,
  getTenantRoomAvailability,
  deleteHotelEventProposal,
  publishHotelEventProposal,
  respondHotelEventProposal,
  reviewHotelEventProposal,
  submitHotelEventProposal,
  bindWorkerToHotelTenant,
} from "./routes/hotelTenant.js";

export function createServer() {
  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Example API routes
  app.get("/api/ping", (_req, res) => {
    res.json({ message: "Hello from Express server v2!" });
  });
  app.get("/api/demo", handleDemo);
  app.get("/api/platform/admin-status", getPlatformAdminStatus);
  app.get("/api/platform/hotels", getPlatformHotels);
  app.post("/api/platform/hotels", onboardPlatformHotel);
  app.post("/api/platform/hotels/verify-domain", verifyPlatformHotelDomain);
  app.post("/api/platform/hotels/activate", activatePlatformHotel);
  app.get("/api/hotel-tenant", getHotelTenant);
  app.post("/api/hotel-details/manage", saveHotelContactDetails);
  app.get("/api/hotel-refund-policy", getPublicRefundPolicy);
  app.get("/api/hotel-refund-policy/manage", getRefundPolicyForManagement);
  app.post("/api/hotel-refund-policy/manage", saveRefundPolicy);
  app.get("/api/hotel-rewards", getHotelRewards);
  app.post("/api/hotel-rewards/enrollment", updateHotelRewardsEnrollment);
  app.post("/api/hotel-complaints", submitHotelComplaint);
  app.get("/api/hotel-booking-data", getPublicHotelBookingData);
  app.get("/api/hotel-offers", getPublicHotelOffers);
  app.post("/api/hotel-newsletter", submitHotelNewsletter);
  app.get("/api/hotel-spa/services", getHotelSpaServices);
  app.get("/api/hotel-spa/availability", getHotelSpaAvailability);
  app.get("/api/hotel-spa/manage", getHotelSpaServicesForManagement);
  app.post("/api/hotel-spa/manage", saveHotelSpaService);
  app.delete("/api/hotel-spa/manage", deleteHotelSpaService);
  app.post("/api/hotel-spa/bookings", createHotelSpaBooking);
  app.post("/api/payments/hotel-spa/session", createHotelSpaPaymentSession);
  app.post("/api/payments/hotel-spa/verify", verifyHotelSpaPayment);
  app.post("/api/payments/hotel-spa/cancel", cancelHotelSpaPayment);
  app.get("/api/hotel-offers/manage/access", checkHotelOfferManagementAccess);
  app.get("/api/hotel-offers/manage", getHotelOffersForManagement);
  app.post("/api/hotel-offers/manage", saveHotelOffer);
  app.get("/api/hotel-display-offers", getPublicHotelDisplayOffers);
  app.get("/api/hotel-display-offers/manage", getHotelDisplayOffersForManagement);
  app.post("/api/hotel-display-offers/manage", saveHotelDisplayOffer);
  app.delete("/api/hotel-display-offers/manage/:offerId", deleteHotelDisplayOffer);
  app.get("/api/hotel-menu-items", getPublicMenuItems);
  app.get("/api/hotel-menu-video/:attachmentId", getPublicMenuVideo);
  app.get("/api/life-journey/episodes", getLifeJourneyEpisodes);
  app.get("/api/life-journey/manage/episodes", getLifeJourneyAdminEpisodes);
  app.post("/api/life-journey/manage/episodes", createLifeJourneyEpisode);
  app.patch("/api/life-journey/manage/episodes/:episodeId", updateLifeJourneyEpisode);
  app.get("/api/life-journey/manage/guests", getLifeJourneyAdminGuests);
  app.post("/api/life-journey/manage/invitations", createLifeJourneyGuestInvitation);
  app.post("/api/life-journey/invitations/accept", acceptLifeJourneyGuestInvitation);
  app.delete("/api/life-journey/manage/invitations/:invitationId", revokeLifeJourneyGuestInvitation);
  app.post("/api/life-journey/manage/assignments", assignLifeJourneyEpisode);
  app.delete("/api/life-journey/manage/assignments/:assignmentId", revokeLifeJourneyAssignment);
  app.post("/api/hotel-menu-availability", requestHotelMenuAvailability);
  app.get("/api/hotel-events", getPublicSpecialEvents);
  app.post("/api/hotel-worker-binding", bindWorkerToHotelTenant);
  app.post("/api/hotel-event-proposals/submit", submitHotelEventProposal);
  app.post("/api/hotel-event-proposals/review", reviewHotelEventProposal);
  app.post("/api/hotel-event-proposals/respond", respondHotelEventProposal);
  app.post("/api/hotel-event-proposals/publish", publishHotelEventProposal);
  app.post("/api/hotel-event-proposals/delete", deleteHotelEventProposal);
  app.post("/api/hotel-availability", getTenantRoomAvailability);
  app.post("/api/special-events/bookings/create", createSpecialEventBooking);
  app.post("/api/special-events/bookings/confirm-free", confirmFreeSpecialEventBooking);
  app.post("/api/payments/flutterwave/hosted-session", createFlutterwaveHostedSession);
  app.post("/api/payments/flutterwave/cancel", cancelFlutterwavePayment);
  app.post("/api/payments/flutterwave/verify", verifyFlutterwavePayment);
  app.post("/api/payments/flutterwave/webhook", handleFlutterwaveWebhook);
  app.post("/api/payments/special-events/session", prepareSpecialEventPayment);
  app.post("/api/payments/special-events/verify", verifySpecialEventPayment);
  app.post("/api/payments/special-events/cancel", cancelSpecialEventPayment);
  app.post("/api/payments/special-events/webhook", handleSpecialEventWebhook);
  app.post("/api/menu-orders/create", createMenuOrder);
  app.post("/api/hotel-bookings/create", createHotelBooking);
  app.post("/api/hotel-bookings/recover", recoverHotelBooking);
  app.post("/api/hotel-bookings/cancel-hold", cancelHotelBookingHold);
  app.post("/api/payments/hotel/session", createHotelPaymentSession);
  app.post("/api/payments/hotel/verify", verifyHotelBookingPayment);
  app.post("/api/payments/hotel/cancel", cancelHotelBookingPayment);
  app.post("/api/payments/hotel/webhook", handleHotelBookingWebhook);
  app.get("/api/books/fx-rates", getExchangeRates);

  return app;
}
