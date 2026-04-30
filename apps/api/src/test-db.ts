import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(__dirname, '../.env') });

async function testConnection() {
  console.log('Testing connection with settings:');
  console.log(`Host: ${process.env.DB_HOST || 'localhost'}`);
  console.log(`Port: ${process.env.DB_PORT || '3306'}`);
  console.log(`User: ${process.env.DB_USER || 'root'}`);
  console.log(`Database: ${process.env.DB_NAME || 'lexsimplify'}`);

  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '3306'),
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASS || '',
    });

    console.log('✅ Successfully connected to MySQL server.');

    try {
      await connection.query(`USE \`${process.env.DB_NAME || 'lexsimplify'}\``);
      console.log(`✅ Successfully connected to database "${process.env.DB_NAME || 'lexsimplify'}".`);
    } catch (dbError: any) {
      if (dbError.code === 'ER_BAD_DB_ERROR') {
        console.error(`❌ Database "${process.env.DB_NAME || 'lexsimplify'}" does not exist.`);
        console.log('Please run the provided SQL script in phpMyAdmin to create the database and tables.');
      } else {
        console.error('❌ Error switching to database:', dbError.message);
      }
    }

    await connection.end();
  } catch (err: any) {
    console.error('❌ Could not connect to MySQL server.');
    console.error('Error Code:', err.code);
    console.error('Message:', err.message);
    console.log('\nPossible solutions:');
    console.log('1. Ensure XAMPP MySQL is started.');
    console.log('2. Check if your MySQL port is different (e.g. 3307) and update .env.');
    console.log('3. Verify if your MySQL has a password and update .env.');
  }
}

testConnection();
