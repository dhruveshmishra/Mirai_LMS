import { Request, Response } from 'express';
import { z } from 'zod';
import { AuthService } from '../services/auth';
import { toUserDto } from '../views';

export class AuthController {
  static async signup(req: Request, res: Response) {
    try {
      const schema = z.object({
        email: z.string().email(),
        name: z.string().min(1),
        password: z.string().min(6),
        collegeCode: z.string().optional().or(z.literal('')),
      });
      const data = schema.parse(req.body);
      const { user, tokens } = await AuthService.signup(data);
      
      res.cookie('refreshToken', tokens.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
      });
      
      res.status(201).json({ user: toUserDto(user), accessToken: tokens.accessToken });
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.issues } });
      }
      res.status(400).json({ error: { code: 'BAD_REQUEST', message: err.message } });
    }
  }

  static async login(req: Request, res: Response) {
    try {
      const schema = z.object({
        email: z.string().email(),
        password: z.string().min(1),
      });
      const data = schema.parse(req.body);
      const { user, tokens } = await AuthService.login(data);

      res.cookie('refreshToken', tokens.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000
      });

      res.json({ user: toUserDto(user), accessToken: tokens.accessToken });
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.issues } });
      }
      res.status(401).json({ error: { code: 'UNAUTHORIZED', message: err.message } });
    }
  }

  static async googleLogin(req: Request, res: Response) {
    try {
      const schema = z.object({
        idToken: z.string().min(1),
      });
      const { idToken } = schema.parse(req.body);
      const { user, tokens } = await AuthService.googleLogin(idToken);

      res.cookie('refreshToken', tokens.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000
      });

      res.json({ user: toUserDto(user), accessToken: tokens.accessToken });
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.issues } });
      }
      res.status(401).json({ error: { code: 'UNAUTHORIZED', message: err.message } });
    }
  }

  static async refresh(req: Request, res: Response) {
    try {
      // Decode user ID from the expired/active access token (usually stored in req.user from auth middleware, 
      // but if the access token is expired, requireAuth might fail. 
      // A common pattern is decoding the token without verification, or keeping the user id in the refresh token logic.
      // Wait, in the requirements: "POST /auth/refresh (cookie) -> {accessToken}". 
      // We need the user ID. We can extract it from the old access token or store it in the JWT.
      // Let's decode the Authorization header if provided.
      const authHeader = req.headers.authorization;
      if (!authHeader?.startsWith('Bearer ')) {
        return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Missing access token' } });
      }
      
      const accessToken = authHeader.split(' ')[1];
      // We don't verify expiration here since they are refreshing it
      // But we need the subject (user id)
      import('jsonwebtoken').then(jwt => {
        const decoded = jwt.decode(accessToken) as { sub: string } | null;
        if (!decoded || !decoded.sub) {
           return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Invalid access token format' } });
        }
        
        const refreshToken = req.cookies?.refreshToken;
        if (!refreshToken) {
          return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Missing refresh token' } });
        }

        AuthService.refresh(decoded.sub, refreshToken).then(({ tokens }) => {
          res.cookie('refreshToken', tokens.refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 7 * 24 * 60 * 60 * 1000
          });
          res.json({ accessToken: tokens.accessToken });
        }).catch(err => {
          res.status(401).json({ error: { code: 'UNAUTHORIZED', message: err.message } });
        });
      });
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async logout(req: Request, res: Response) {
    try {
      const refreshToken = req.cookies?.refreshToken;
      if (req.user && refreshToken) {
        await AuthService.logout(req.user.id, refreshToken);
      }
      res.clearCookie('refreshToken');
      res.status(204).send();
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async me(req: Request, res: Response) {
    try {
      if (!req.user) {
         return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Not authenticated' }});
      }
      const user = await AuthService.me(req.user.id);
      const { college, ...rest } = user as any;
      res.json({ user: toUserDto(rest), college });
    } catch (err: any) {
      res.status(401).json({ error: { code: 'UNAUTHORIZED', message: err.message } });
    }
  }
}
