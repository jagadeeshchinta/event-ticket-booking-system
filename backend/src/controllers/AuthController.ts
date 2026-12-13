import type { NextFunction, Request, Response } from 'express';
import type { AuthService } from '../services/AuthService.js';
import { getAuthenticatedUser } from '../middleware/authMiddleware.js';

/**
 * Express request handlers for authentication endpoints.
 */
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.authService.register(req.body ?? {});
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  };

  login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.authService.login(req.body ?? {});
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  me = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const authUser = getAuthenticatedUser(req);
      const user = this.authService.getProfile(authUser.id);
      res.status(200).json({ user });
    } catch (err) {
      next(err);
    }
  };
}
