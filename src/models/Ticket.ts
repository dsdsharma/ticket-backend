import mongoose, { Document, Model, Schema } from 'mongoose';

export type TicketPriority = 'Low' | 'Medium' | 'High';
export type TicketStatus = 'Open' | 'In Progress' | 'Closed';

export interface ITicket {
  subject: string;
  message: string;
  priority: TicketPriority;
  status: TicketStatus;
  createdBy: mongoose.Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ITicketDocument extends ITicket, Document {}

const ticketSchema = new Schema<ITicketDocument>(
  {
    subject: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    priority: {
      type: String,
      required: true,
      enum: ['Low', 'Medium', 'High'],
    },
    status: {
      type: String,
      required: true,
      enum: ['Open', 'In Progress', 'Closed'],
      default: 'Open',
    },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

export const Ticket: Model<ITicketDocument> = mongoose.model<ITicketDocument>(
  'Ticket',
  ticketSchema
);
