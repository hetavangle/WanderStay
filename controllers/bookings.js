const Booking = require("../models/booking.js");
const Listing = require("../models/listing.js");
const ExpressError = require("../utility/ExpressError.js");

const GST_RATE = 0.18;
const MAX_NIGHTS = 90;
const DAY = 24 * 60 * 60 * 1000;
const DATES_TAKEN = "Those dates are already booked. Please choose different dates.";

const parseDate = (value) => {
  const date = new Date(`${value}T00:00:00Z`);
  return !isNaN(date) && date.toISOString().startsWith(value) ? date : null;
};

const formatDate = (date) =>
  date.toLocaleDateString("en-IN", { timeZone: "UTC", dateStyle: "medium" });

const getStay = async (req) => {
  const listing = await Listing.findById(req.params.id);
  if (!listing) throw new ExpressError(404, "Listing not found!");
  if (!listing.price) return { error: "This stay has no price yet, so it can't be booked." };

  const checkIn = parseDate(req.query.checkIn);
  const checkOut = parseDate(req.query.checkOut);
  if (!checkIn || !checkOut) return { error: "Please choose your check-in and check-out dates." };

  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  if (checkIn < parseDate(today)) return { error: "Check-in can't be in the past." };

  const nightCount = (checkOut - checkIn) / DAY;
  if (nightCount < 1) return { error: "Check-out must be after check-in." };
  if (nightCount > MAX_NIGHTS) return { error: `You can book up to ${MAX_NIGHTS} nights at a time.` };

  const nights = Array.from({ length: nightCount }, (_, i) => new Date(checkIn.getTime() + i * DAY));
  if (await Booking.exists({ listing: listing._id, nights: { $in: nights } })) {
    return { error: DATES_TAKEN };
  }

  const subtotal = listing.price * nightCount;
  const gst = Math.round(subtotal * GST_RATE);
  return { listing, checkIn, checkOut, nights, subtotal, gst, total: subtotal + gst };
};

module.exports.renderCheckout = async (req, res) => {
  const stay = await getStay(req);
  if (stay.error) {
    req.flash("error", stay.error);
    return res.redirect(`/listings/${req.params.id}`);
  }
  res.render("bookings/checkout.ejs", {
    ...stay,
    formatDate,
    gstPercent: GST_RATE * 100,
    checkoutUrl: req.originalUrl,
  });
};

module.exports.createBooking = async (req, res) => {
  const { error, listing, checkIn, checkOut, nights, total } = await getStay(req);
  if (error) {
    req.flash("error", error);
    return res.redirect(`/listings/${req.params.id}`);
  }
  try {
    await Booking.create({ listing: listing._id, guest: req.user._id, checkIn, checkOut, nights, total });
  } catch (err) {
    if (err.code !== 11000) throw err;
    req.flash("error", DATES_TAKEN);
    return res.redirect(`/listings/${req.params.id}`);
  }
  req.flash(
    "success",
    `Stay booked from ${formatDate(checkIn)} to ${formatDate(checkOut)}. Total ₹${total.toLocaleString("en-IN")} including GST. No payment was collected.`,
  );
  res.redirect(`/listings/${req.params.id}`);
};
