import mongoose, { Schema, Document } from "mongoose";

export interface IEmailTracking extends Document {
  leadId: mongoose.Types.ObjectId;
  emailId?: string; // from Resend
  status: "SENT" | "OPENED" | "CLICKED";
  openedAt?: Date;
  clickedAt?: Date;
  createdAt: Date;
}

const EmailTrackingSchema: Schema = new Schema({
  leadId: { type: Schema.Types.ObjectId, ref: "Lead", required: true },
  emailId: { type: String },
  status: { type: String, enum: ["SENT", "OPENED", "CLICKED"], default: "SENT" },
  openedAt: { type: Date },
  clickedAt: { type: Date },
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.models.EmailTracking ||
  mongoose.model<IEmailTracking>("EmailTracking", EmailTrackingSchema);
