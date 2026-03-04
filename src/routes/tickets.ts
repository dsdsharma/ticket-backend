import express, { Request, Response } from 'express';
import { Ticket } from '../models/Ticket';
import { authGuard } from '../middleware/authGuard';
import { success, error } from '../utils/response';

const router = express.Router();

const PRIORITIES = ['Low', 'Medium', 'High'] as const;
const STATUSES = ['Open', 'In Progress', 'Closed'] as const;

async function listTicketsHandler(req: Request, res: Response): Promise<void> {
  try {
    const { search, status, dateFrom, dateTo, page: pageRaw, size: sizeRaw } = req.query as {
      search?: string;
      status?: string;
      dateFrom?: string;
      dateTo?: string;
      page?: string;
      size?: string;
    };

    const page = Math.max(1, Number(pageRaw) || 1);
    const size = Math.max(1, Math.min(100, Number(sizeRaw) || 10));

    const filter: any = { createdBy: req.user!.id };

    if (search && typeof search === 'string' && search.trim()) {
      filter.subject = { $regex: search.trim(), $options: 'i' };
    }

    if (status && STATUSES.includes(status as (typeof STATUSES)[number])) {
      filter.status = status;
    }
    if (dateFrom || dateTo) {
      filter.createdAt = {} as any;
      if (dateFrom) {
        const d = new Date(dateFrom);
        if (isNaN(d.getTime())) {
          error(res, 'Invalid dateFrom', 400);
          return;
        }
        filter.createdAt.$gte = d;
      }
      if (dateTo) {
        const d = new Date(dateTo);
        if (isNaN(d.getTime())) {
          error(res, 'Invalid dateTo', 400);
          return;
        }
        // make dateTo inclusive for the whole day (up to 23:59:59.999)
        d.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = d;
      }
    }

    const total = await Ticket.countDocuments(filter);

    const tickets = await Ticket.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * size)
      .limit(size)
      .populate('createdBy', 'name email')
      .lean();

    const data = tickets.map((t) => ({
      id: t._id,
      subject: t.subject,
      message: t.message,
      priority: t.priority,
      status: t.status,
      createdBy: t.createdBy,
      createdAt: t.createdAt,
    }));

    success(res, data, 'Tickets retrieved', { page, limit: size, total });
  } catch (err) {
    error(res, (err as Error).message ?? 'Failed to list tickets', 500);
  }
}

router.post('/', authGuard, async (req: Request, res: Response): Promise<void> => {
  try {
    const { subject, message, priority, status } = req.body as {
      subject?: string;
      message?: string;
      priority?: string;
      status?: string;
    };

    if (!subject || typeof subject !== 'string' || !subject.trim()) {
      error(res, 'Subject is required', 400);
      return;
    }
    if (!message || typeof message !== 'string' || !message.trim()) {
      error(res, 'Message is required', 400);
      return;
    }
    if (!priority || !PRIORITIES.includes(priority as (typeof PRIORITIES)[number])) {
      error(res, 'Priority must be one of: Low, Medium, High', 400);
      return;
    }
    if (status && !STATUSES.includes(status as (typeof STATUSES)[number])) {
      error(res, 'Status must be one of: Open, In Progress, Closed', 400);
      return;
    }

    const ticket = await Ticket.create({
      subject: subject.trim(),
      message: message.trim(),
      priority,
      // allow overriding initial status if provided, otherwise default defined in schema
      ...(status ? { status } : {}),
      createdBy: req.user!.id,
    });

    const populated = await Ticket.findById(ticket._id)
      .populate('createdBy', 'name email')
      .lean();

    success(
      res,
      {
        id: populated!._id,
        subject: populated!.subject,
        message: populated!.message,
        priority: populated!.priority,
        status: populated!.status,
        createdBy: populated!.createdBy,
        createdAt: populated!.createdAt,
      },
      'Ticket created',
      null,
      201
    );
  } catch (err) {
    error(res, (err as Error).message ?? 'Failed to create ticket', 500);
  }
});

router.patch('/:id', authGuard, async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params as { id: string };
    const { status } = req.body as { status?: string };

    if (!status || !STATUSES.includes(status as (typeof STATUSES)[number])) {
      error(res, 'Status must be one of: Open, In Progress, Closed', 400);
      return;
    }

    const ticket = await Ticket.findOneAndUpdate(
      { _id: id, createdBy: req.user!.id },
      { status },
      { new: true }
    )
      .populate('createdBy', 'name email')
      .lean();

    if (!ticket) {
      error(res, 'Ticket not found', 404);
      return;
    }

    success(res, {
      id: ticket._id,
      subject: ticket.subject,
      message: ticket.message,
      priority: ticket.priority,
      status: ticket.status,
      createdBy: ticket.createdBy,
      createdAt: ticket.createdAt,
      updatedAt: ticket.updatedAt,
    }, 'Ticket status updated');
  } catch (err) {
    error(res, (err as Error).message ?? 'Failed to update ticket', 500);
  }
});

router.get('/list', authGuard, listTicketsHandler);

export default router;
