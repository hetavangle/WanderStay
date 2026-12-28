const express = require("express");
const router = express.Router({ mergeParams: true });
const wrapAsync = require("../utility/wrapAsync.js");
const { isLoggedIn } = require("../middleware.js");
const bookingController = require("../controllers/bookings.js");

router
  .route("/")
  .get(isLoggedIn, wrapAsync(bookingController.renderCheckout))
  .post(isLoggedIn, wrapAsync(bookingController.createBooking));

module.exports = router;
