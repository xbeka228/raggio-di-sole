import { Request, Response } from 'express';
import * as svc from '../services/favorite.service';

export const list = async (req: Request, res: Response) => res.json(await svc.list(req.user!.id));
export const add = async (req: Request, res: Response) => { await svc.add(req.user!.id, Number(req.params.productId)); res.status(204).end(); };
export const remove = async (req: Request, res: Response) => { await svc.remove(req.user!.id, Number(req.params.productId)); res.status(204).end(); };
