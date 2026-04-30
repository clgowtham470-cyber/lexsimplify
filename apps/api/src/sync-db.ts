import sequelize from './config/database';
import { Comparison } from './models';

async function syncDb() {
  try {
    await sequelize.authenticate();
    console.log('Database connected.');
    await Comparison.sync({ alter: true });
    console.log('Comparison table synced.');
    process.exit(0);
  } catch (error) {
    console.error('Error syncing DB:', error);
    process.exit(1);
  }
}

syncDb();
