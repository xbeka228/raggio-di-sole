import { Request, Response } from 'express';
import * as svc from '../services/review.service';
import { reviewSchema } from '../validators';

export const list = async (req: Request, res: Response) => res.json(await svc.list(Number(req.params.id)));
export const create = async (req: Request, res: Response) => res.status(201).json(await svc.upsert(req.user!.id, Number(req.params.id), reviewSchema.parse(req.body)));
export const remove = async (req: Request, res: Response) => { await svc.remove(Number(req.params.id), req.user!); res.status(204).end(); };
