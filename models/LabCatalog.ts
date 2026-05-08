import mongoose, { Schema, Document, Model } from "mongoose";

export interface ICatalogParameter {
  name: string;
  unit: string;
  referenceRange: string; // e.g. "4.5–11.0"
  min?: number;
  max?: number;
}

export interface ILabCatalog extends Document {
  testName: string;
  description?: string;
  parameters: ICatalogParameter[];
  createdAt: Date;
  updatedAt: Date;
}

const CatalogParameterSchema = new Schema<ICatalogParameter>(
  {
    name:           { type: String, required: true, trim: true },
    unit:           { type: String, required: true, trim: true },
    referenceRange: { type: String, required: true, trim: true },
    min:            { type: Number },
    max:            { type: Number },
  },
  { _id: false }
);

const LabCatalogSchema = new Schema<ILabCatalog>(
  {
    testName:    { type: String, required: true, unique: true, trim: true },
    description: { type: String, trim: true },
    parameters:  { type: [CatalogParameterSchema], default: [] },
  },
  { timestamps: true }
);

LabCatalogSchema.index({ testName: 1 });

const LabCatalog: Model<ILabCatalog> =
  mongoose.models.LabCatalog ?? mongoose.model<ILabCatalog>("LabCatalog", LabCatalogSchema);

export default LabCatalog;
