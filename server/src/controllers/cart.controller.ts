import { Request, Response } from 'express';
import * as svc from '../services/cart.service';
import { cartItemSchema, cartMergeSchema, quantitySchema } from '../validators';

const uid = (req: Request) => req.user!.id;
const vid = (req: Request) => Number(req.params.variantId);

export const get = async (req: Request, res: Response) => res.json(await svc.getCart(uid(req)));
export const resolve = async (req: Request, res: Response) => res.json(await svc.resolve(cartMergeSchema.parse(req.body).items));
export const add = async (req: Request, res: Response) => {
  const { variantId, quantity } = cartItemSchema.parse(req.body);
  res.json(await svc.addItem(uid(req), variantId, quantity));
};
export const setQty = async (req: Request, res: Response) => res.json(await svc.setQuantity(uid(req), vid(req), quantitySchema.parse(req.body).quantity));
export const remove = async (req: Request, res: Response) => res.json(await svc.removeItem(uid(req), vid(req)));
export const merge = async (req: Request, res: Response) => res.json(await svc.merge(uid(req), cartMergeSchema.parse(req.body).items));
