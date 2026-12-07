import { app } from './app';
import { env } from './config/env';

app.listen(env.port, () => console.log(`API: http://localhost:${env.port}/api`));
