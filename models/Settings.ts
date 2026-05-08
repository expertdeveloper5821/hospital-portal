import mongoose, { Schema, Document, Model } from "mongoose";

export interface ISettings extends Document {
  hospitalName: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  logo: string | null;
}

const SettingsSchema = new Schema<ISettings>(
  {
    hospitalName: { type: String, default: "City Hospital", trim: true },
    tagline:      { type: String, default: "Caring for your health", trim: true },
    address:      { type: String, default: "", trim: true },
    phone:        { type: String, default: "", trim: true },
    email:        { type: String, default: "", trim: true },
    website:      { type: String, default: "", trim: true },
    logo:         { type: String, default: null },
  },
  { timestamps: true }
);

const Settings: Model<ISettings> =
  mongoose.models.Settings ?? mongoose.model<ISettings>("Settings", SettingsSchema);

export default Settings;
