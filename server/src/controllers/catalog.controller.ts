import { Request, Response } from 'express';
import * as svc from '../services/product.service';
import { HttpError } from '../middleware/errors';

export const list = async (req: Request, res: Response) => res.json(await svc.listProducts(req.query));
export const meta = async (_req: Request, res: Response) => res.json(await svc.filterMeta());
export const categories = async (_req: Request, res: Response) => res.json(await svc.listCategories());
export const one = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) throw new HttpError(404, 'Товар не найден');
  res.json(await svc.getProduct(id));
};
