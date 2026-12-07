import { Request, Response } from 'express';
import * as svc from '../services/auth.service';
import { loginSchema, profileSchema, registerSchema } from '../validators';

export const register = async (req: Request, res: Response) => res.status(201).json(await svc.register(registerSchema.parse(req.body)));
export const login = async (req: Request, res: Response) => res.json(await svc.login(loginSchema.parse(req.body)));
export const me = async (req: Request, res: Response) => res.json(await svc.me(req.user!.id));
export const updateMe = async (req: Request, res: Response) => res.json(await svc.updateProfile(req.user!.id, profileSchema.parse(req.body)));
