import { Request, Response } from 'express';
import * as svc from '../services/order.service';
import { orderSchema } from '../validators';

export const create = async (req: Request, res: Response) => res.status(201).json(await svc.createOrder(req.user!.id, orderSchema.parse(req.body)));
export const mine = async (req: Request, res: Response) => res.json(await svc.myOrders(req.user!.id));
