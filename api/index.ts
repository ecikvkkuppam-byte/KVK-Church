import type { Request, Response } from 'express';
import { createExpressApp } from '../server.ts';

const appPromise = createExpressApp({ serveFrontend: false });

export default async function handler(req: Request, res: Response) {
  const app = await appPromise;
  return app(req, res);
}
