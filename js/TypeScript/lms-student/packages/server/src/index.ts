import express, { type Express } from 'express';
import cookieParser from 'cookie-parser';
import { createDb, type DbClient } from '@lms/db';
import { createFakeCertMintService } from './fakeCertMintService';
import { createFakePayGateService } from './fakePayGateService';
import { createCertMintClient, type CertMintClient } from './certMintClient';
import { createPayGateClient, type PayGateClient } from './payGateClient';
import { createAuthRoutes } from './routes/auth';
import { createEnrollmentRoutes } from './routes/enrollments';
import { createRefundRequestRoutes } from './routes/refundRequests';
import { createGroupOrderRoutes } from './routes/groupOrders';
import { createCertificateRoutes } from './routes/certificates';

export interface AppClients {
  certMint: CertMintClient;
  payGate: PayGateClient;
}

export function createApp(db: DbClient, clients: AppClients): Express {
  const app = express();
  app.use(express.json());
  app.use(cookieParser());

  app.use(createFakeCertMintService());
  app.use(createFakePayGateService());

  app.use(createAuthRoutes(db));
  app.use(createEnrollmentRoutes(db, clients.certMint));
  app.use(createRefundRequestRoutes(db, clients.payGate));
  app.use(createGroupOrderRoutes(db, clients.payGate));
  app.use(createCertificateRoutes(db));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  return app;
}

const isMain =
  process.argv[1] != null && import.meta.url.endsWith(process.argv[1].split('/').pop()!);

if (isMain) {
  const port = Number(process.env.SERVER_PORT ?? 4000);
  const baseUrl = `http://localhost:${port}`;
  const { db } = createDb();
  const app = createApp(db, {
    certMint: createCertMintClient(baseUrl),
    payGate: createPayGateClient(baseUrl),
  });
  app.listen(port, () => {
    console.log(`LMS server listening on ${baseUrl}`);
  });
}
