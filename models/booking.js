const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const bookingSchema = new Schema({
  listing: {
    type: Schema.Types.ObjectId,
    ref: "Listing",
    required: true,
  },
  guest: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  checkIn: { type: Date, required: true },
  checkOut: { type: Date, required: true },
  nights: [Date],
  total: { type: Number, required: true },
});

// One booking per listing per night, even if two guests confirm at once.
bookingSchema.index({ listing: 1, nights: 1 }, { unique: true });

module.exports = mongoose.model("Booking", bookingSchema);
