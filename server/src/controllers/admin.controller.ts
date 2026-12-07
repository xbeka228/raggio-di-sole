import { Request, Response } from 'express';
import * as svc from '../services/admin.service';
import * as products from '../services/product.service';
import { categorySchema, productSchema, statusSchema } from '../validators';

const id = (req: Request) => Number(req.params.id);

export const productCreate = async (req: Request, res: Response) => res.status(201).json(await svc.createProduct(productSchema.parse(req.body)));
export const productUpdate = async (req: Request, res: Response) => res.json(await svc.updateProduct(id(req), productSchema.parse(req.body)));
export const productDelete = async (req: Request, res: Response) => { await svc.deleteProduct(id(req)); res.status(204).end(); };
export const productList = async (req: Request, res: Response) => res.json(await products.listProducts({ ...req.query, limit: 60 }));

export const categoryCreate = async (req: Request, res: Response) => res.status(201).json(await svc.createCategory(categorySchema.parse(req.body)));
export const categoryUpdate = async (req: Request, res: Response) => res.json(await svc.updateCategory(id(req), categorySchema.parse(req.body)));
export const categoryDelete = async (req: Request, res: Response) => { await svc.deleteCategory(id(req)); res.status(204).end(); };

export const orders = async (_req: Request, res: Response) => res.json(await svc.allOrders());
export const orderStatus = async (req: Request, res: Response) => res.json(await svc.setOrderStatus(id(req), statusSchema.parse(req.body).status));
export const stats = async (_req: Request, res: Response) => res.json(await svc.stats());
