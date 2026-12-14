const mongoose = require("mongoose");

// Shared media metadata sub-document used by Property and Unit. Only URLs and
// optional provider identifiers are stored in Module 4; the actual upload
// pipeline is a later concern.
const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    publicId: { type: String, trim: true, default: null },
    caption: { type: String, trim: true, maxlength: 200, default: null },
  },
  { _id: false },
);

module.exports = { imageSchema };
